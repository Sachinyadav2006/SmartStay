const Hotel = require("../models/Hotel");
const Room = require("../models/Room");
const Booking = require("../models/Booking");
const Review = require("../models/Review");
const NotificationState = require("../models/ManagerNotificationState");
const mongoose = require("mongoose");

const dayMs = 86400000;
const dateString = (date) => date.toISOString().slice(0, 10);
const parseDay = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(date.getTime()) && dateString(date) === value ? date : null;
};
const ownedHotels = (manager) => Hotel.find({ manager }).select("_id hotelName city").lean();
const normalizedName = (name) => String(name || "").trim().toLowerCase();

// Older reviews only have a hotel name. Include them only when that name
// identifies one property across the whole collection.
async function reviewFilter(hotels) {
  const names = [...new Set(hotels.map((hotel) => normalizedName(hotel.hotelName)).filter(Boolean))];
  const matches = names.length ? await Hotel.find({
    $expr: { $in: [{ $toLower: { $trim: { input: "$hotelName" } } }, names] },
  }).select("hotelName").lean() : [];
  const counts = new Map();
  matches.forEach((hotel) => {
    const name = normalizedName(hotel.hotelName);
    counts.set(name, (counts.get(name) || 0) + 1);
  });
  const uniqueNames = names.filter((name) => counts.get(name) === 1);
  return { $or: [
    { hotelId: { $in: hotels.map((hotel) => hotel._id) } },
    { hotelId: null, $expr: { $in: [{ $toLower: { $trim: { input: { $ifNull: ["$hotelName", ""] } } } }, uniqueNames] } },
  ] };
}

const handle = (fn) => async (req, res) => {
  try { return await fn(req, res); }
  catch (error) {
    console.error("Manager operation error:", error.message);
    return res.status(500).json({ message: "Unable to complete this manager operation." });
  }
};

exports.getReviews = handle(async (req, res) => {
  const hotels = await ownedHotels(req.user._id);
  const filter = await reviewFilter(hotels);
  const reviews = await Review.find(filter).populate("user", "name")
    .sort({ createdAt: -1 }).limit(100).lean();
  return res.json({ reviews });
});

exports.replyReview = handle(async (req, res) => {
  const reply = typeof req.body.reply === "string" ? req.body.reply.trim() : "";
  if (!mongoose.isValidObjectId(req.params.id) || !reply || reply.length > 1000) {
    return res.status(400).json({ message: "Enter a reply of up to 1,000 characters." });
  }
  const filter = await reviewFilter(await ownedHotels(req.user._id));
  const review = await Review.findOneAndUpdate(
    { _id: req.params.id, ...filter },
    { $set: { managerReply: reply, repliedAt: new Date() } },
    { new: true, runValidators: true }
  ).populate("user", "name");
  if (!review) return res.status(404).json({ message: "Review not found for your properties." });
  return res.json({ review, message: "Reply saved." });
});

exports.getNotifications = handle(async (req, res) => {
  const hotels = await ownedHotels(req.user._id);
  const ids = hotels.map((hotel) => String(hotel._id));
  const [bookings, reviews, state] = await Promise.all([
    Booking.find({ hotelId: { $in: ids } }).sort({ updatedAt: -1 }).limit(40).lean(),
    Review.find(await reviewFilter(hotels)).sort({ createdAt: -1 }).limit(30).lean(),
    NotificationState.findOne({ manager: req.user._id }).lean(),
  ]);
  const read = new Set(state?.readKeys || []);
  const events = [];
  bookings.forEach((booking) => {
    const date = booking.updatedAt || booking.createdAt;
    events.push({ key: "booking:" + booking._id + ":" + booking.status + ":" + new Date(date).toISOString(),
      title: "Booking " + booking.status.toLowerCase(), detail: booking.hotelName + " · " + booking.room, date });
    if (booking.paymentStatus !== "Pending") events.push({
      key: "payment:" + booking._id + ":" + booking.paymentStatus,
      title: "Payment " + booking.paymentStatus.toLowerCase(), detail: booking.hotelName, date: booking.paidAt || date,
    });
    if (booking.refund?.requestedAt) events.push({
      key: "refund:" + booking._id + ":" + booking.refund.status,
      title: "Refund " + booking.refund.status.toLowerCase(), detail: booking.hotelName,
      date: booking.refund.updatedAt || booking.refund.requestedAt,
    });
  });
  reviews.forEach((review) => events.push({ key: "review:" + review._id,
    title: "New guest review", detail: review.hotelName + " · " + review.rating + "/5", date: review.createdAt }));
  const notifications = events.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 50)
    .map((event) => ({ ...event, read: read.has(event.key) }));
  return res.json({ notifications, unreadCount: notifications.filter((item) => !item.read).length });
});

exports.markNotificationsRead = handle(async (req, res) => {
  const keys = Array.isArray(req.body.keys)
    ? req.body.keys.filter((key) => typeof key === "string" && key.length <= 160).slice(0, 100) : [];
  if (!keys.length) return res.status(400).json({ message: "Select notifications to mark read." });
  await NotificationState.updateOne({ manager: req.user._id },
    { $addToSet: { readKeys: { $each: keys } } }, { upsert: true });
  return res.json({ message: "Notifications marked as read." });
});

exports.getCalendar = handle(async (req, res) => {
  const start = req.query.start ? parseDay(req.query.start) : parseDay(dateString(new Date()));
  if (!start) return res.status(400).json({ message: "Choose a valid start date." });
  const end = new Date(start.getTime() + 14 * dayMs);
  const hotels = await ownedHotels(req.user._id);
  const ids = hotels.map((hotel) => hotel._id);
  const [rooms, bookings] = await Promise.all([
    Room.find({ hotelId: { $in: ids }, status: { $in: ["Available", "Occupied"] } })
      .select("hotelId type").lean(),
    Booking.find({ hotelId: { $in: ids.map(String) }, status: { $in: ["Confirmed", "Pending Payment"] },
      checkIn: { $lt: end }, checkOut: { $gt: start } }).select("hotelId room rooms checkIn checkOut").lean(),
  ]);
  const days = Array.from({ length: 14 }, (_, i) => dateString(new Date(start.getTime() + i * dayMs)));
  const rows = new Map();
  rooms.forEach((room) => {
    const hotel = hotels.find((item) => String(item._id) === String(room.hotelId));
    if (!hotel) return;
    const type = room.type === "Premium" ? "Deluxe" : room.type;
    const key = String(hotel._id) + ":" + type;
    const row = rows.get(key) || { hotel: hotel.hotelName, type, total: 0, reserved: days.map(() => 0) };
    row.total += 1;
    rows.set(key, row);
  });
  bookings.forEach((booking) => {
    const row = rows.get(String(booking.hotelId) + ":" + booking.room);
    if (!row) return;
    days.forEach((day, index) => {
      const time = parseDay(day).getTime();
      if (new Date(booking.checkIn).getTime() <= time && new Date(booking.checkOut).getTime() > time) {
        row.reserved[index] += booking.rooms;
      }
    });
  });
  return res.json({ days, rows: [...rows.values()] });
});

exports.getReport = handle(async (req, res) => {
  const from = req.query.from ? parseDay(req.query.from) : null;
  const last = req.query.to ? parseDay(req.query.to) : null;
  if ((req.query.from && !from) || (req.query.to && !last) || (from && last && last < from)) {
    return res.status(400).json({ message: "Choose a valid date range." });
  }
  const range = { ...(from ? { $gte: from } : {}), ...(last ? { $lt: new Date(last.getTime() + dayMs) } : {}) };
  const dateFilter = Object.keys(range).length ? range : { $type: "date" };
  const hotels = await ownedHotels(req.user._id);
  const ids = hotels.map((hotel) => String(hotel._id));
  const [bookingDays, paymentDays] = await Promise.all([
    Booking.aggregate([
      { $match: { hotelId: { $in: ids }, createdAt: dateFilter } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
        bookings: { $sum: 1 }, confirmed: { $sum: { $cond: [{ $eq: ["$status", "Confirmed"] }, 1, 0] } } } },
    ]),
    Booking.aggregate([
      { $match: { hotelId: { $in: ids }, paymentStatus: { $in: ["Paid", "Demo payment successful"] }, paidAt: dateFilter } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$paidAt" } },
        revenue: { $sum: { $cond: [{ $eq: ["$paymentStatus", "Paid"] }, "$total", 0] } },
        demoRevenue: { $sum: { $cond: [{ $eq: ["$paymentStatus", "Demo payment successful"] }, "$total", 0] } } } },
    ]),
  ]);
  const days = new Map();
  bookingDays.forEach((day) => days.set(day._id, { date: day._id, bookings: day.bookings, confirmed: day.confirmed, revenue: 0, demoRevenue: 0 }));
  paymentDays.forEach((day) => {
    const row = days.get(day._id) || { date: day._id, bookings: 0, confirmed: 0, revenue: 0, demoRevenue: 0 };
    row.revenue = day.revenue;
    row.demoRevenue = day.demoRevenue;
    days.set(day._id, row);
  });
  const rows = [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
  const totals = rows.reduce((sum, row) => ({
    bookings: sum.bookings + row.bookings, confirmed: sum.confirmed + row.confirmed,
    revenue: sum.revenue + row.revenue, demoRevenue: sum.demoRevenue + row.demoRevenue,
  }), { bookings: 0, confirmed: 0, revenue: 0, demoRevenue: 0 });
  return res.json({ from: from ? dateString(from) : null, to: last ? dateString(last) : null, rows, totals });
});

exports.getPayments = handle(async (req, res) => {
  const ids = (await ownedHotels(req.user._id)).map((hotel) => String(hotel._id));
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const filter = { hotelId: { $in: ids } };
  const [total, payments] = await Promise.all([
    Booking.countDocuments(filter),
    Booking.find(filter).select("hotelName total status paymentStatus paymentMethod paymentId razorpayOrderId paidAt refund createdAt")
      .sort({ createdAt: -1 }).skip((page - 1) * 25).limit(25).lean(),
  ]);
  return res.json({ payments, page, totalPages: Math.max(1, Math.ceil(total / 25)) });
});

exports.updateRefund = handle(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid booking." });
  const ids = (await ownedHotels(req.user._id)).map((hotel) => String(hotel._id));
  const booking = await Booking.findOne({ _id: req.params.id, hotelId: { $in: ids } });
  if (!booking) return res.status(404).json({ message: "Payment not found." });
  if (!["Paid", "Refunded"].includes(booking.paymentStatus)) {
    return res.status(400).json({ message: "Only real paid bookings can have a refund recorded." });
  }
  const { status } = req.body;
  const reason = String(req.body.reason || "").trim();
  const reference = String(req.body.reference || "").trim();
  if (!["Requested", "Processing", "Refunded", "Failed"].includes(status) || reason.length > 500 || reference.length > 100) {
    return res.status(400).json({ message: "Invalid refund details." });
  }
  const current = booking.refund?.status || "Not requested";
  const allowed = { "Not requested": ["Requested"], Requested: ["Processing", "Refunded", "Failed"],
    Processing: ["Refunded", "Failed"], Failed: ["Requested"], Refunded: [] };
  if (!allowed[current]?.includes(status) || (status === "Requested" && !reason) ||
      (status === "Refunded" && !reference)) {
    return res.status(400).json({ message: "Check the refund status, reason and provider reference." });
  }
  booking.refund = { status, reason: reason || booking.refund?.reason || "",
    reference: reference || booking.refund?.reference || "",
    requestedAt: booking.refund?.requestedAt || new Date(), updatedAt: new Date() };
  if (status === "Refunded") booking.paymentStatus = "Refunded";
  await booking.save();
  return res.json({ booking, message: "Refund record updated. No money was transferred by this action." });
});

