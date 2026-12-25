
const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    hotelName: {
      type: String,
      required: true,
      trim: true,
    },

    hotelId: { type: mongoose.Schema.Types.ObjectId, ref: "Hotel" },
    managerReply: { type: String, trim: true, maxlength: 1000, default: "" },
    repliedAt: { type: Date, default: null },

    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },

    comment: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 1000,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Review", reviewSchema);
