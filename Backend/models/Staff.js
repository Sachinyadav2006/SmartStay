const mongoose = require("mongoose");

const staffSchema = new mongoose.Schema(
  {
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
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, trim: true, default: "" },
    role: {
      type: String,
      required: true,
      enum: ["Property manager", "Front desk", "Housekeeping", "Maintenance", "Security", "Other"],
    },
    status: {
      type: String,
      enum: ["Active", "On leave", "Inactive"],
      default: "Active",
    },
  },
  { timestamps: true }
);

staffSchema.index({ manager: 1, email: 1 }, { unique: true });

module.exports = mongoose.model("Staff", staffSchema);
