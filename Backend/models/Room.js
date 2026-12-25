const mongoose = require("mongoose");

const reservationSchema = new mongoose.Schema({
  bookingId: { type: mongoose.Schema.Types.ObjectId, required: true },
  checkIn: { type: Date, required: true },
  checkOut: { type: Date, required: true },
}, { _id: false });

const roomSchema = new mongoose.Schema(
  {
    reservations: { type: [reservationSchema], default: undefined, select: false },
    manager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    hotelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hotel",
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["Standard", "Deluxe", "Premium", "Suite", "Family", "Accessible"],
      required: true,
    },
    bedType: {
      type: String,
      enum: ["Single bed", "Twin beds", "Double bed", "Queen bed", "King bed", "Bunk beds"],
      required: true,
    },
    bedCount: { type: Number, required: true, min: 1, max: 10 },
    adults: { type: Number, required: true, min: 1, max: 20 },
    children: { type: Number, default: 0, min: 0, max: 20 },
    size: { type: Number, default: 0, min: 0 },
    rate: { type: Number, required: true, min: 1 },
    image: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Available", "Occupied", "Maintenance", "Out of service"],
      default: "Available",
    },
    amenities: { type: [String], default: [] },
    description: { type: String, default: "", trim: true, maxlength: 1500 },
  },
  { timestamps: true }
);

roomSchema.index({ hotelId: 1, name: 1 }, { unique: true });

module.exports = mongoose.model("Room", roomSchema);







