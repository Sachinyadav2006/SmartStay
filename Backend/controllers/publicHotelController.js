const Hotel = require("../models/Hotel");
const Room = require("../models/Room");
const Review = require("../models/Review");
const Booking = require("../models/Booking");
const mongoose = require("mongoose");
const { BookingError, availability } = require("../services/bookingInventory");

const normalizeHotelName = (name) => String(name || "").trim().toLowerCase().replace(/\s+/g, " ");

exports.getPriceCalendar = async (req, res) => {
  try {
    const { id } = req.params;
    const start = req.query.start || new Date().toISOString().slice(0, 10);
    const date = new Date(start + "T00:00:00.000Z");
    if (!mongoose.isValidObjectId(id) || !/^\d{4}-\d{2}-\d{2}$/.test(start) ||
        Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== start)
      return res.status(400).json({ message: "Choose a valid hotel and start date." });
    const hotel = await Hotel.findOne({ _id: id, status: "Active" }).select("_id").lean();
    if (!hotel) return res.status(404).json({ message: "Hotel not found." });
    const day = 86400000;
    const end = new Date(date.getTime() + 14 * day);
    const [rooms, bookings] = await Promise.all([
      Room.find({ hotelId: id, status: { $in: ["Available", "Occupied"] } }).select("type rate").lean(),
      Booking.find({ hotelId: id, status: { $in: ["Confirmed", "Pending Payment"] },
        checkIn: { $lt: end }, checkOut: { $gt: date } }).select("room rooms checkIn checkOut").lean(),
    ]);
    const days = Array.from({ length: 14 }, (_, index) => {
      const time = date.getTime() + index * day;
      const reserved = {};
      bookings.forEach((booking) => {
        if (new Date(booking.checkIn).getTime() < time + day && new Date(booking.checkOut).getTime() > time)
          reserved[booking.room] = (reserved[booking.room] || 0) + booking.rooms;
      });
      const rates = {};
      rooms.forEach((room) => {
        const type = room.type === "Premium" ? "Deluxe" : room.type;
        if (["Standard", "Deluxe", "Suite"].includes(type)) (rates[type] ||= []).push(room.rate);
      });
      const available = Object.entries(rates).flatMap(([type, values]) =>
        values.sort((a, b) => a - b).slice(reserved[type] || 0));
      return { date: new Date(time).toISOString().slice(0, 10), price: available.length ? Math.min(...available) : null };
    });
    return res.json({ days });
  } catch (error) {
    console.error("Price calendar:", error.message);
    return res.status(500).json({ message: "Unable to load the price calendar." });
  }
};

exports.getPublicHotels = async (req, res) => {
  try {
    const hotels = await Hotel.find({ status: "Active" })
      .select("hotelName city state country address description image images amenities propertyType category status")
      .sort({ createdAt: -1 })
      .lean();

    const hotelIds = hotels.map((hotel) => hotel._id);
    const reviewGroups = await Review.aggregate([
      { $group: { _id: { hotelId: "$hotelId", hotelName: "$hotelName" }, total: { $sum: "$rating" }, count: { $sum: 1 } } },
    ]);
    const reviewsByName = new Map();
    const reviewsById = new Map();
    reviewGroups.forEach((group) => {
      const id = group._id.hotelId;
      const key = id ? String(id) : normalizeHotelName(group._id.hotelName);
      if (!key) return;
      const map = id ? reviewsById : reviewsByName;
      const previous = map.get(key) || { total: 0, count: 0 };
      map.set(key, { total: previous.total + group.total, count: previous.count + group.count });
    });
    const roomRates = await Room.aggregate([
      { $match: { hotelId: { $in: hotelIds }, status: "Available" } },
      { $group: { _id: { hotelId: "$hotelId", type: "$type" }, startingPrice: { $min: "$rate" } } },
    ]);
    const rateByHotelId = new Map();
    roomRates.forEach((room) => {
      const hotelId = String(room._id.hotelId);
      const tier = room._id.type === "Premium" ? "Deluxe" : room._id.type;
      if (!["Standard", "Deluxe", "Suite"].includes(tier)) return;
      const rates = rateByHotelId.get(hotelId) || {};
      rates[tier] = Math.min(rates[tier] || Infinity, room.startingPrice);
      rateByHotelId.set(hotelId, rates);
    });

    return res.status(200).json({
      hotels: hotels.map((hotel) => {
        const roomRatesForHotel = rateByHotelId.get(String(hotel._id)) || {};
        const availableRates = Object.values(roomRatesForHotel);
        const linked = reviewsById.get(String(hotel._id));
        const legacy = reviewsByName.get(normalizeHotelName(hotel.hotelName));
        const reviewSummary = {
          total: (linked?.total || 0) + (legacy?.total || 0),
          count: (linked?.count || 0) + (legacy?.count || 0),
        };
        const primaryImage = [hotel.image, ...(Array.isArray(hotel.images) ? hotel.images : [])]
          .find((value) => typeof value === "string" && value.trim());
        return {
          ...hotel,
          id: String(hotel._id),
          name: hotel.hotelName,
          location: [hotel.city, hotel.state, hotel.country].filter(Boolean).join(", "),
          type: hotel.propertyType,
          image: primaryImage?.trim() || "",
          facilities: hotel.amenities || [],
          roomRates: roomRatesForHotel,
          price: availableRates.length ? Math.min(...availableRates) : 0,
          bookable: availableRates.length > 0,
          rating: reviewSummary.count ? Number((reviewSummary.total / reviewSummary.count).toFixed(1)) : 0,
          reviews: reviewSummary?.count || 0,
        };
      }),
    });
  } catch (error) {
    console.error("Get public hotels error:", error.message);
    return res.status(500).json({ message: "Unable to fetch hotels" });
  }
};

exports.getAvailability = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid hotel." });
    const hotel = await Hotel.exists({ _id: req.params.id, status: "Active" });
    if (!hotel) return res.status(404).json({ message: "Hotel not found." });
    const { checkIn, checkOut, rooms = 1 } = req.query;
    return res.json(await availability(req.params.id, checkIn, checkOut, rooms));
  } catch (error) {
    if (error instanceof BookingError) return res.status(error.status).json({ message: error.message });
    console.error("Availability error:", error.message);
    return res.status(500).json({ message: "Unable to load room availability." });
  }
};
