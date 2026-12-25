






const mongoose = require("mongoose");

const hotelSchema = new mongoose.Schema(
  {
    manager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    hotelName: {
      type: String,
      required: true,
      trim: true,
    },

    propertyType: {
      type: String,
      enum: ["Hotel", "Resort", "Guest house", "Serviced apartment", "Hostel"],
      default: "Hotel",
    },

    category: {
      type: String,
      enum: ["Unrated", "3 star", "4 star", "5 star"],
      default: "Unrated",
    },

    city: {
      type: String,
      required: true,
      trim: true,
    },

    state: { type: String, trim: true, default: "" },
    postalCode: { type: String, trim: true, default: "" },
    country: { type: String, trim: true, default: "India" },

    address: {
      type: String,
      required: true,
    },

    description: {
      type: String,
      default: "",
    },

    image: {
      type: String,
      default: "",
    },

    images: {
      type: [String],
      default: [],
    },

    amenities: {
      type: [String],
      default: [],
    },

    contactNumber: {
      type: String,
      trim: true,
      default: "",
    },

    contactEmail: { type: String, trim: true, lowercase: true, default: "" },
    checkIn: { type: String, default: "14:00" },
    checkOut: { type: String, default: "11:00" },

    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Hotel", hotelSchema);

