




const Booking = require("../models/Booking");
const Hotel = require("../models/Hotel");
const Room = require("../models/Room");
const User = require("../models/User");
const mongoose = require("mongoose");
const { notification } = require("../services/emailNotifications");
const { BookingError, createReservation, releaseRooms, expirePendingBookings, withinHold } = require("../services/bookingInventory");

const getPeriodStart = (period) => {
  const now = new Date();
  const start = new Date(now);

  if (period === "week") {
    start.setUTCDate(start.getUTCDate() - 6);
  } else if (period === "year") {
    start.setUTCMonth(0, 1);
  } else if (period === "day") {
    start.setUTCHours(0, 0, 0, 0);
  } else {
    // Default period is the current month.
    start.setUTCDate(1);
  }

  if (period !== "day") start.setUTCHours(0, 0, 0, 0);
  return start;
};

exports.getDashboardSummary = async (req, res) => {
  try {
    const allowedPeriods = ["day", "week", "month", "year"];
    const requestedPeriod = String(req.query.period || "month").toLowerCase();
    const period = allowedPeriods.includes(requestedPeriod) ? requestedPeriod : "month";
    const periodStart = getPeriodStart(period);
    const yearStart = new Date();
    yearStart.setUTCMonth(0, 1);
    yearStart.setUTCHours(0, 0, 0, 0);
    const todayStart = new Date();
    todayStart.setUTCHours(0, 0, 0, 0);
    const tomorrowStart = new Date(todayStart);
    tomorrowStart.setUTCDate(tomorrowStart.getUTCDate() + 1);

    // Hotel.manager is the ownership boundary. Never aggregate every guest's
    // booking data without first restricting it to this manager's properties.
    const hotels = await Hotel.find({ manager: req.user._id })
      .select("_id hotelName city status")
      .sort({ createdAt: -1 })
      .lean();
    const hotelIds = hotels.map((hotel) => String(hotel._id));
    const ownedBookingFilter = { hotelId: { $in: hotelIds } };
    const periodBookingFilter = {
      ...ownedBookingFilter,
      createdAt: { $gte: periodStart },
    };

    const [bookingTotals, revenueTotals, revenueByMonth, roomTotals, recentBookings, checkIns, checkOuts] = await Promise.all([
      Booking.aggregate([
        { $match: periodBookingFilter },
        {
          $group: {
            _id: null,
            totalBookings: { $sum: 1 },
            confirmedBookings: {
              $sum: { $cond: [{ $eq: ["$status", "Confirmed"] }, 1, 0] },
            },
            pendingBookings: {
              $sum: { $cond: [{ $eq: ["$status", "Pending Payment"] }, 1, 0] },
            },
            cancelledBookings: {
              $sum: { $cond: [{ $eq: ["$status", "Cancelled"] }, 1, 0] },
            },
            pendingPayments: {
              $sum: {
                $cond: [{ $eq: ["$paymentStatus", "Pending"] }, "$total", 0],
              },
            },
          },
        },
      ]),
      Booking.aggregate([
        {
          $match: {
            ...ownedBookingFilter,
            paymentStatus: { $in: ["Paid", "Demo payment successful"] },
            paidAt: { $gte: periodStart },
          },
        },
        {
          $group: {
            _id: null,
            paidRevenue: {
              $sum: { $cond: [{ $eq: ["$paymentStatus", "Paid"] }, "$total", 0] },
            },
            demoRevenue: {
              $sum: {
                $cond: [
                  { $eq: ["$paymentStatus", "Demo payment successful"] },
                  "$total",
                  0,
                ],
              },
            },
          },
        },
      ]),
      Booking.aggregate([
        {
          $match: {
            ...ownedBookingFilter,
            paymentStatus: "Paid",
            paidAt: { $gte: yearStart },
          },
        },
        {
          $group: {
            _id: { $month: "$paidAt" },
            revenue: { $sum: "$total" },
          },
        },
      ]),
      Room.aggregate([
        { $match: { manager: req.user._id, hotelId: { $in: hotels.map((hotel) => hotel._id) } } },
        {
          $group: {
            _id: null,
            totalRooms: { $sum: 1 },
            availableRooms: { $sum: { $cond: [{ $eq: ["$status", "Available"] }, 1, 0] } },
            occupiedRooms: { $sum: { $cond: [{ $eq: ["$status", "Occupied"] }, 1, 0] } },
            maintenanceRooms: { $sum: { $cond: [{ $eq: ["$status", "Maintenance"] }, 1, 0] } },
            outOfServiceRooms: { $sum: { $cond: [{ $eq: ["$status", "Out of service"] }, 1, 0] } },
          },
        },
      ]),
      Booking.find(ownedBookingFilter)
        .select("hotelId hotelName city room checkIn checkOut guests rooms total status paymentStatus paymentMethod paidAt createdAt updatedAt")
        .populate("user", "name email")
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
      Booking.countDocuments({
        ...ownedBookingFilter,
        status: "Confirmed",
        checkIn: { $gte: todayStart, $lt: tomorrowStart },
      }),
      Booking.countDocuments({
        ...ownedBookingFilter,
        status: "Confirmed",
        checkOut: { $gte: todayStart, $lt: tomorrowStart },
      }),
    ]);

    const totals = bookingTotals[0] || {
      totalBookings: 0,
      confirmedBookings: 0,
      pendingBookings: 0,
      cancelledBookings: 0,
      pendingPayments: 0,
    };
    const revenue = revenueTotals[0] || { paidRevenue: 0, demoRevenue: 0 };
    const roomSummary = roomTotals[0] || {
      totalRooms: 0,
      availableRooms: 0,
      occupiedRooms: 0,
      maintenanceRooms: 0,
      outOfServiceRooms: 0,
    };
    const occupancyBase = roomSummary.totalRooms - roomSummary.maintenanceRooms - roomSummary.outOfServiceRooms;

    return res.status(200).json({
      period,
      periodStart,
      summary: {
        totalHotels: hotels.length,
        activeHotels: hotels.filter((hotel) => hotel.status === "Active").length,
        totalBookings: totals.totalBookings,
        confirmedBookings: totals.confirmedBookings,
        pendingBookings: totals.pendingBookings,
        cancelledBookings: totals.cancelledBookings,
        paidRevenue: revenue.paidRevenue,
        demoRevenue: revenue.demoRevenue,
        pendingPayments: totals.pendingPayments,
        totalRooms: roomSummary.totalRooms,
        availableRooms: roomSummary.availableRooms,
        occupiedRooms: roomSummary.occupiedRooms,
        maintenanceRooms: roomSummary.maintenanceRooms,
        outOfServiceRooms: roomSummary.outOfServiceRooms,
        occupancyRate: occupancyBase > 0
          ? Math.round((roomSummary.occupiedRooms / occupancyBase) * 100)
          : 0,
      },
      operations: { checkInsToday: checkIns, checkOutsToday: checkOuts },
      revenueByMonth: Array.from({ length: 12 }, (_, index) => ({
        month: index + 1,
        revenue: revenueByMonth.find((item) => item._id === index + 1)?.revenue || 0,
      })),
      hotels,
      recentBookings,
    });
  } catch (error) {
    console.error("Manager dashboard summary error:", error.message);
    return res.status(500).json({ message: "Unable to load manager dashboard" });
  }
};
exports.getHotels = async (req, res) => {
  try {
    const hotels = await Hotel.find({ manager: req.user._id })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({ hotels });
  } catch (error) {
    console.error("Get manager hotels error:", error.message);
    return res.status(500).json({ message: "Unable to fetch manager hotels" });
  }
};

exports.updateHotelStatus = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid hotel id" });
    }
    const { status } = req.body;
    if (!["Active", "Inactive"].includes(status)) {
      return res.status(400).json({ message: "Select Active or Inactive status" });
    }

    const hotel = await Hotel.findOneAndUpdate(
      { _id: req.params.id, manager: req.user._id },
      { $set: { status } },
      { new: true, runValidators: true }
    ).lean();

    if (!hotel) return res.status(404).json({ message: "Hotel not found for this manager" });
    return res.status(200).json({ message: "Hotel status updated", hotel });
  } catch (error) {
    console.error("Update manager hotel status error:", error.message);
    return res.status(500).json({ message: "Unable to update hotel status" });
  }
};

const validPropertyImage = (image) => !image || (
  typeof image === "string" && image.length <= 3_500_000 &&
  (image.startsWith("https://") || /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(image))
);

exports.updateHotel = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid hotel id" });
    const fields = {
      name: "hotelName", propertyType: "propertyType", category: "category", address: "address",
      city: "city", state: "state", postalCode: "postalCode", country: "country",
      phone: "contactNumber", email: "contactEmail", checkIn: "checkIn", checkOut: "checkOut",
      description: "description", image: "image", status: "status",
    };
    const updates = {};
    for (const [input, field] of Object.entries(fields)) {
      if (req.body[input] !== undefined) updates[field] = req.body[input];
    }
    if (!Object.keys(updates).length) return res.status(400).json({ message: "Provide at least one hotel field to update" });
    if (updates.hotelName !== undefined && !String(updates.hotelName).trim()) {
      return res.status(400).json({ message: "Hotel name is required" });
    }
    if (updates.contactEmail !== undefined && !/^\S+@\S+\.\S+$/.test(String(updates.contactEmail).trim())) {
      return res.status(400).json({ message: "Enter a valid contact email" });
    }
    if (updates.image !== undefined && !validPropertyImage(updates.image)) {
      return res.status(400).json({ message: "Use a secure image URL or JPEG, PNG or WebP image up to 2.5 MB" });
    }
    const hotel = await Hotel.findOneAndUpdate(
      { _id: req.params.id, manager: req.user._id },
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();
    if (!hotel) return res.status(404).json({ message: "Hotel not found for this manager" });
    return res.status(200).json({ message: "Hotel updated successfully", hotel });
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") return res.status(400).json({ message: error.message });
    console.error("Update manager hotel error:", error.message);
    return res.status(500).json({ message: "Unable to update hotel" });
  }
};

exports.deleteHotel = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid hotel id" });
    const hotel = await Hotel.findOne({ _id: req.params.id, manager: req.user._id }).select("_id").lean();
    if (!hotel) return res.status(404).json({ message: "Hotel not found for this manager" });
    const [hasRooms, hasBookings] = await Promise.all([
      Room.exists({ hotelId: hotel._id, manager: req.user._id }),
      Booking.exists({ hotelId: String(hotel._id) }),
    ]);
    if (hasRooms || hasBookings) {
      return res.status(409).json({ message: "This hotel has rooms or bookings. Set it to Inactive instead of deleting it." });
    }
    await Hotel.deleteOne({ _id: hotel._id, manager: req.user._id });
    return res.status(200).json({ message: "Hotel deleted successfully", hotelId: hotel._id });
  } catch (error) {
    console.error("Delete manager hotel error:", error.message);
    return res.status(500).json({ message: "Unable to delete hotel" });
  }
};

exports.updateBookingStatus = async (req, res) => {
  try {
    await expirePendingBookings();
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid booking id" });
    const { status } = req.body;
    if (!["Confirmed", "Cancelled", "Completed"].includes(status))
      return res.status(400).json({ message: "Select a valid booking status" });
    const hotels = await Hotel.find({ manager: req.user._id }).select("_id").lean();
    const permitted = status === "Cancelled"
      ? { $or: [{ status: "Confirmed" }, { status: "Pending Payment", ...withinHold() }] }
      : status === "Completed" ? { status: "Confirmed" }
      : { status: "Pending Payment", paymentStatus: { $in: ["Paid", "Demo payment successful"] }, ...withinHold() };
    const booking = await Booking.findOneAndUpdate({
      _id: req.params.id, hotelId: { $in: hotels.map((h) => String(h._id)) }, ...permitted,
    }, { $set: { status },
        ...(status === "Cancelled" ? { $push: { notifications: notification("booking_cancelled") } }
          : status === "Confirmed" ? { $push: { notifications: notification("booking_confirmed") } } : {}) },
        { returnDocument: "after", runValidators: true }).populate("user", "name email");
    if (!booking) return res.status(409).json({ message: "Booking not found or already closed." });
    if (status === "Cancelled") await releaseRooms(booking._id);
    return res.json({ message: "Booking status updated", booking });
  } catch (error) {
    console.error("Update manager booking status error:", error.message);
    return res.status(500).json({ message: "Unable to update booking status" });
  }
};

exports.createBooking = async (req, res) => {
  try {
    const { guestId, hotelId, room, checkIn, checkOut, guests, rooms } = req.body;
    if (!mongoose.isValidObjectId(guestId) || !mongoose.isValidObjectId(hotelId))
      return res.status(400).json({ message: "Select a valid guest and hotel." });
    const [hotel, guest] = await Promise.all([
      Hotel.findOne({ _id: hotelId, manager: req.user._id }).lean(),
      User.findById(guestId).select("_id").lean(),
    ]);
    if (!hotel || !guest) return res.status(404).json({ message: "Hotel or guest not found." });
    const booking = await createReservation({ hotel, userId: guest._id, room, rooms, guests, checkIn, checkOut });
    const populated = await Booking.findById(booking._id).populate("user", "name email").lean();
    return res.status(201).json({ message: "Booking created; payment is still pending", booking: populated });
  } catch (error) {
    if (error instanceof BookingError) return res.status(error.status).json({ message: error.message });
    console.error("Create manager booking error:", error.message);
    return res.status(500).json({ message: "Unable to create booking." });
  }
};

exports.getCustomers = async (req, res) => {
  try {
    const hotels = await Hotel.find({ manager: req.user._id }).select("_id").lean();
    const hotelIds = hotels.map((hotel) => String(hotel._id));
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
    const pipeline = [
      { $match: { hotelId: { $in: hotelIds } } },
      {
        $group: {
          _id: "$user",
          bookingCount: { $sum: 1 },
          paidTotal: { $sum: { $cond: [{ $eq: ["$paymentStatus", "Paid"] }, "$total", 0] } },
          lastBookingAt: { $max: "$createdAt" },
        },
      },
      {
        $lookup: {
          from: User.collection.name,
          localField: "_id",
          foreignField: "_id",
          as: "guest",
        },
      },
      { $unwind: { path: "$guest", preserveNullAndEmptyArrays: true } },
    ];

    const search = String(req.query.search || "").trim();
    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      pipeline.push({ $match: { $or: [{ "guest.name": regex }, { "guest.email": regex }] } });
    }

    pipeline.push(
      {
        $project: {
          _id: 1,
          name: { $ifNull: ["$guest.name", "Guest"] },
          email: { $ifNull: ["$guest.email", ""] },
          bookingCount: 1,
          paidTotal: 1,
          lastBookingAt: 1,
          customerType: {
            $switch: {
              branches: [
                { case: { $gte: ["$bookingCount", 5] }, then: "Loyal" },
                { case: { $gte: ["$bookingCount", 2] }, then: "Returning" },
              ],
              default: "New",
            },
          },
        },
      },
      {
        $facet: {
          customers: [
            { $sort: { lastBookingAt: -1 } },
            { $skip: (page - 1) * limit },
            { $limit: limit },
          ],
          total: [{ $count: "count" }],
        },
      }
    );

    const [result] = await Booking.aggregate(pipeline);
    const total = result?.total?.[0]?.count || 0;
    return res.status(200).json({
      customers: (result?.customers || []).map((customer) => ({ ...customer, _id: String(customer._id) })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Get manager customers error:", error.message);
    return res.status(500).json({ message: "Unable to fetch manager customers" });
  }
};

exports.createHotel = async (req, res) => {
  try {
    const {
      name, propertyType, category, address, city, state, postalCode,
      country, phone, email, checkIn, checkOut, description, amenities, image,
    } = req.body;

    const required = { name, propertyType, address, city, state, postalCode, country, phone, email };
    const missingField = Object.entries(required).find(([, value]) => typeof value !== "string" || !value.trim());
    if (missingField) {
      return res.status(400).json({ message: `${missingField[0]} is required` });
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      return res.status(400).json({ message: "Enter a valid contact email" });
    }
    if (!validPropertyImage(image)) {
      return res.status(400).json({ message: "Use a secure image URL or JPEG, PNG or WebP image up to 2.5 MB" });
    }

    const hotel = await Hotel.create({
      manager: req.user._id,
      hotelName: name.trim(),
      propertyType,
      category: category || "Unrated",
      address: address.trim(),
      city: city.trim(),
      state: state.trim(),
      postalCode: postalCode.trim(),
      country: country.trim(),
      contactNumber: phone.trim(),
      contactEmail: email.trim().toLowerCase(),
      checkIn: checkIn || "14:00",
      checkOut: checkOut || "11:00",
      description: description || "",
      image: image || "",
      amenities: Array.isArray(amenities)
        ? amenities.map((item) => String(item).trim()).filter(Boolean)
        : typeof amenities === "string"
          ? amenities.split(",").map((item) => item.trim()).filter(Boolean)
          : [],
      status: "Active",
    });

    return res.status(201).json({ message: "Hotel created successfully", hotel });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    console.error("Create manager hotel error:", error.message);
    return res.status(500).json({ message: "Unable to create hotel" });
  }
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

exports.getBookings = async (req, res) => {
  try {
    await expirePendingBookings();
    const ownedHotels = await Hotel.find({ manager: req.user._id }).select("_id").lean();
    const hotelIds = ownedHotels.map((hotel) => String(hotel._id));
    const filter = { hotelId: { $in: hotelIds } };
    const allowedStatuses = ["Pending Payment", "Confirmed", "Cancelled", "Completed"];

    if (req.query.status && req.query.status !== "All statuses") {
      if (!allowedStatuses.includes(req.query.status)) {
        return res.status(400).json({ message: "Invalid booking status filter" });
      }
      filter.status = req.query.status;
    }

    if (req.query.from || req.query.to) {
      const from = req.query.from ? new Date(req.query.from) : null;
      const to = req.query.to ? new Date(req.query.to) : null;
      if ((from && Number.isNaN(from.getTime())) || (to && Number.isNaN(to.getTime()))) {
        return res.status(400).json({ message: "Invalid date filter" });
      }
      filter.checkIn = {};
      if (from) filter.checkIn.$gte = from;
      if (to) filter.checkIn.$lte = to;
    }

    const search = String(req.query.search || "").trim();
    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      const matchingUsers = await User.find({ $or: [{ name: regex }, { email: regex }] })
        .select("_id")
        .lean();
      const searchConditions = [
        { hotelName: regex },
        { city: regex },
        { room: regex },
      ];
      if (matchingUsers.length) searchConditions.push({ user: { $in: matchingUsers.map((user) => user._id) } });
      if (mongoose.isValidObjectId(search)) searchConditions.push({ _id: search });
      filter.$or = searchConditions;
    }

    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 50));
    const [total, bookings] = await Promise.all([
      Booking.countDocuments(filter),
      Booking.find(filter)
        .populate("user", "name email")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    return res.status(200).json({
      bookings,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Get manager bookings error:", error.message);
    return res.status(500).json({ message: "Unable to fetch manager bookings" });
  }
};
