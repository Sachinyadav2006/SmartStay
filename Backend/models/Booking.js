
const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema({
  type: { type: String, enum: ["booking_confirmed", "booking_cancelled", "payment_receipt"], required: true },
  state: { type: String, enum: ["pending", "processing", "sent", "failed"], default: "pending" },
  attempts: { type: Number, default: 0 },
  nextAttemptAt: { type: Date, default: Date.now },
  leaseId: mongoose.Schema.Types.ObjectId,
  leaseUntil: Date,
  sentAt: Date,
}, { _id: true });

const bookingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    holdExpiresAt: { type: Date, default: null },
    expiredAt: { type: Date, default: null },
    roomsReleasedAt: { type: Date, default: null },
    notifications: { type: [notificationSchema], default: undefined, select: false },
    allocatedRoomIds: { type: [mongoose.Schema.Types.ObjectId], default: undefined },
    nightlyRates: { type: [Number], default: undefined },
    subtotal: { type: Number, min: 0 },
    taxAmount: { type: Number, min: 0 },
    hotelId: {
      type: String,
      required: true,
    },
    hotelName: {
      type: String,
      required: true,
    },
    city: {
      type: String,
      required: true,
    },
    image: {
      type: String,
      default: "",
    },
    checkIn: {
      type: Date,
      required: true,
    },
    checkOut: {
      type: Date,
      required: true,
    },
    guests: {
      type: Number,
      required: true,
      min: 1,
    },
    room: {
      type: String,
      enum: ["Standard", "Deluxe", "Suite"],
      required: true,
    },
    rooms: {
      type: Number,
      required: true,
      min: 1,
    },
    nights: {
      type: Number,
      required: true,
      min: 1,
    },
    total: {
      type: Number,
      required: true,
      min: 0,
    },
    couponCode: { type: String, default: "" },
    discount: { type: Number, default: 0, min: 0 },
    digitalCheckIn: {
      arrivalTime: { type: String, default: "" },
      requests: { type: String, default: "", maxlength: 300 },
      submittedAt: { type: Date, default: null },
    },
    status: {
      type: String,
      enum: ["Pending Payment", "Confirmed", "Cancelled", "Completed"],
      default: "Pending Payment",
    },
    paymentStatus: {
      type: String,
      enum: ["Pending", "Demo payment successful","Paid", "Refunded"],
      default: "Pending",
    },
    paymentMethod: {
      type: String,
      default: "",
    },
    paymentId: {
      type: String,
      default: "",
    },
    razorpayOrderId: {
  type: String,
  default: "",
},
    paidAt: {
      type: Date,
      default: null,
    },
    refund: {
      status: { type: String, enum: ["Not requested", "Requested", "Processing", "Refunded", "Failed"], default: "Not requested" },
      reason: { type: String, trim: true, maxlength: 500, default: "" },
      reference: { type: String, trim: true, maxlength: 100, default: "" },
      requestedAt: { type: Date, default: null },
      updatedAt: { type: Date, default: null },
    },
  },
  { timestamps: true }
  
);

bookingSchema.index({ status: 1, holdExpiresAt: 1 });
module.exports = mongoose.model("Booking", bookingSchema);
