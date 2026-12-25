const mongoose = require("mongoose");
const Hotel = require("../models/Hotel");
const Room = require("../models/Room");
const Booking = require("../models/Booking");

const allowedFields = [
  "name", "type", "bedType", "bedCount", "adults", "children",
  "size", "rate", "status", "amenities", "description", "image",
];

const isValidImage = (image) => !image || (
  typeof image === "string" && image.length <= 3_500_000 &&
  (image.startsWith("https://") || /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(image))
);

const cleanAmenities = (value) => {
  const values = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : [];
  return values.map((item) => String(item).trim()).filter(Boolean);
};

const sendError = (res, error, fallback) => {
  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({ message: error.message });
  }
  if (error.code === 11000) {
    return res.status(409).json({ message: "This room name/number already exists in this hotel." });
  }
  console.error(fallback, error.message);
  return res.status(500).json({ message: fallback });
};

exports.getRooms = async (req, res) => {
  try {
    const ownedHotels = await Hotel.find({ manager: req.user._id }).select("_id").lean();
    const ownedHotelIds = ownedHotels.map((hotel) => hotel._id);
    const filter = { manager: req.user._id, hotelId: { $in: ownedHotelIds } };

    if (req.query.hotelId) {
      if (!mongoose.isValidObjectId(req.query.hotelId)) {
        return res.status(400).json({ message: "Invalid hotelId" });
      }
      filter.hotelId = { $in: ownedHotelIds, $eq: req.query.hotelId };
    }
    if (req.query.status) filter.status = req.query.status;

    const rooms = await Room.find(filter)
      .populate("hotelId", "hotelName city")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({ rooms });
  } catch (error) {
    return sendError(res, error, "Unable to fetch rooms");
  }
};

exports.createRoom = async (req, res) => {
  try {
    const { hotelId } = req.body;
    if (!mongoose.isValidObjectId(hotelId)) {
      return res.status(400).json({ message: "Select a valid hotel" });
    }

    const hotel = await Hotel.findOne({ _id: hotelId, manager: req.user._id })
      .select("_id hotelName")
      .lean();
    if (!hotel) return res.status(404).json({ message: "Hotel not found for this manager" });
    if (!isValidImage(req.body.image)) {
      return res.status(400).json({ message: "Use a secure image URL or JPEG, PNG or WebP image up to 2.5 MB" });
    }

    const room = await Room.create({
      manager: req.user._id,
      hotelId: hotel._id,
      name: req.body.name,
      type: req.body.type,
      bedType: req.body.bedType,
      bedCount: req.body.bedCount,
      adults: req.body.adults,
      children: req.body.children || 0,
      size: req.body.size || 0,
      rate: req.body.rate,
      image: req.body.image || "",
      status: req.body.status || "Available",
      amenities: cleanAmenities(req.body.amenities),
      description: req.body.description || "",
    });

    const populatedRoom = await Room.findById(room._id).populate("hotelId", "hotelName city").lean();
    return res.status(201).json({ message: "Room created successfully", room: populatedRoom });
  } catch (error) {
    return sendError(res, error, "Unable to create room");
  }
};

exports.updateRoom = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid room id" });
    }

    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = field === "amenities" ? cleanAmenities(req.body[field]) : req.body[field];
      }
    }
    if (req.body.hotelId !== undefined) {
      if (!mongoose.isValidObjectId(req.body.hotelId)) {
        return res.status(400).json({ message: "Select a valid hotel" });
      }
      const hotel = await Hotel.findOne({ _id: req.body.hotelId, manager: req.user._id }).select("_id").lean();
      if (!hotel) return res.status(404).json({ message: "Hotel not found for this manager" });
      updates.hotelId = hotel._id;
    }
    if (updates.image !== undefined && !isValidImage(updates.image)) {
      return res.status(400).json({ message: "Use a secure image URL or JPEG, PNG or WebP image up to 2.5 MB" });
    }
    if (!Object.keys(updates).length) {
      return res.status(400).json({ message: "Provide at least one room field to update" });
    }

    let changingIdentity = false;
    if (updates.hotelId !== undefined || updates.type !== undefined) {
      const existing = await Room.findOne({ _id: req.params.id, manager: req.user._id }).select("+reservations").lean();
      if (!existing) return res.status(404).json({ message: "Room not found" });
      changingIdentity = (updates.hotelId !== undefined && String(updates.hotelId) !== String(existing.hotelId)) ||
        (updates.type !== undefined && updates.type !== existing.type);
      if (!changingIdentity) { delete updates.hotelId; delete updates.type; }
      if (changingIdentity && existing.reservations?.some((r) => r.checkOut > new Date()))
        return res.status(409).json({ message: "This room has upcoming reservations. Cancel them before moving or changing its type." });
    }
    const room = await Room.findOneAndUpdate(
      { _id: req.params.id, manager: req.user._id,
        ...(changingIdentity ? {
          reservations: { $not: { $elemMatch: { checkOut: { $gt: new Date() } } } },
        } : {}) },
      { $set: updates },
      { new: true, runValidators: true }
    ).populate("hotelId", "hotelName city");

    if (!room) return res.status(404).json({ message: "Room not found" });
    return res.status(200).json({ message: "Room updated successfully", room });
  } catch (error) {
    return sendError(res, error, "Unable to update room");
  }
};

exports.deleteRoom = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid room id" });
    }
    const room = await Room.findOne({ _id: req.params.id, manager: req.user._id });
    if (!room) return res.status(404).json({ message: "Room not found" });
    const hasFutureBookings = await Booking.exists({
      hotelId: String(room.hotelId),
      room: room.type,
      checkOut: { $gt: new Date() },
      status: { $in: ["Confirmed", "Pending Payment"] },
    });
    if (hasFutureBookings) {
      return res.status(409).json({ message: "This room type has upcoming bookings. Cancel or complete those bookings before deleting the room." });
    }
    const deleted = await Room.deleteOne({ _id: room._id, manager: req.user._id,
      reservations: { $not: { $elemMatch: { checkOut: { $gt: new Date() } } } } });
    if (!deleted.deletedCount) return res.status(409).json({ message: "This room has upcoming reservations." });
    return res.status(200).json({ message: "Room deleted successfully", roomId: room._id });
  } catch (error) {
    return sendError(res, error, "Unable to delete room");
  }
};
