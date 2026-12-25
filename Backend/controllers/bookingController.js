

const Booking = require("../models/Booking");
const Hotel = require("../models/Hotel");
const { notification } = require("../services/emailNotifications");
const { invoiceNumber, isReceiptEligible, buildInvoicePdf } = require("../services/invoicePdf");
const { BookingError, createReservation, releaseRooms, expirePendingBookings, withinHold } = require("../services/bookingInventory");
const mongoose = require("mongoose");
const Razorpay = require("razorpay");
const crypto = require("crypto");


// Initialize Razorpay once, at module scope.
const razorpay =
  process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
    ? new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
      })
    : null;

// Create a booking using live room inventory and rates.
exports.createBooking = async (req, res) => {
  try {
    const { hotelId, room, rooms, guests, checkIn, checkOut, couponCode } = req.body;
    if (!mongoose.isValidObjectId(hotelId)) return res.status(400).json({ message: "Select a valid hotel." });
    const hotel = await Hotel.findOne({ _id: hotelId, status: "Active" }).lean();
    if (!hotel) return res.status(404).json({ message: "Hotel not found." });
    const booking = await createReservation({ hotel, userId: req.user._id, room, rooms, guests, checkIn, checkOut, couponCode });
    return res.status(201).json({ message: "Booking created successfully", booking });
  } catch (error) {
    if (error instanceof BookingError) return res.status(error.status).json({ message: error.message });
    console.error("Create booking error:", error.message);
    return res.status(500).json({ message: "Unable to create booking" });
  }
};

// Record arrival preferences for a confirmed stay.
exports.digitalCheckIn = async (req, res) => {
  try {
    const { arrivalTime, requests = "" } = req.body;
    if (typeof arrivalTime !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(arrivalTime) ||
        typeof requests !== "string" || requests.length > 300)
      return res.status(400).json({ message: "Enter an arrival time and requests up to 300 characters." });
    const booking = await Booking.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id, status: "Confirmed" },
      { $set: { digitalCheckIn: { arrivalTime, requests: requests.trim(), submittedAt: new Date() } } },
      { returnDocument: "after", runValidators: true }
    );
    if (!booking) return res.status(404).json({ message: "Confirmed booking not found." });
    return res.json({ booking, message: "Arrival details saved." });
  } catch (error) {
    return res.status(400).json({ message: "Unable to save arrival details." });
  }
};

// Get the logged-in user's bookings
exports.getMyBookings = async (req, res) => {
  try {
    await expirePendingBookings();
    const bookings = await Booking.find({
      user: req.user._id,
    }).sort({ createdAt: -1 });

    const hotelIds = [...new Set(bookings.map((booking) => booking.hotelId))]
      .filter((id) => mongoose.isValidObjectId(id));
    const hotels = hotelIds.length
      ? await Hotel.find({ _id: { $in: hotelIds } }).select("checkIn checkOut").lean()
      : [];
    const hotelTimes = new Map(hotels.map((hotel) => [String(hotel._id), hotel]));

    return res.status(200).json({
      bookings: bookings.map((booking) => {
        const record = booking.toObject();
        const hotel = hotelTimes.get(String(booking.hotelId));
        return {
          ...record,
          hotelCheckInTime: hotel?.checkIn || "14:00",
          hotelCheckOutTime: hotel?.checkOut || "11:00",
        };
      }),
    });
  } catch (error) {
    console.error("Get bookings error:", error);
    return res.status(500).json({
      message: "Unable to fetch bookings",
    });
  }
};

// Cancel a booking and release its rooms.
exports.cancelBooking = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid booking." });
    const booking = await Booking.findOneAndUpdate({
      _id: req.params.id, user: req.user._id, status: { $in: ["Confirmed", "Pending Payment"] },
    }, { $set: { status: "Cancelled" }, $push: { notifications: notification("booking_cancelled") } },
      { returnDocument: "after" });
    if (!booking) return res.status(404).json({ message: "Cancellable booking not found." });
    await releaseRooms(booking._id);
    return res.json({ message: "Booking cancelled successfully", booking });
  } catch (error) {
    console.error("Cancel booking error:", error.message);
    return res.status(500).json({ message: "Unable to cancel booking" });
  }
};

// Demo payment (does not charge real money)
exports.confirmDemoPayment = async (req, res) => {
  try {
    await expirePendingBookings();
    const { paymentMethod } = req.body;
    const allowedMethods = ["UPI", "Card", "Net Banking"];

    if (!allowedMethods.includes(paymentMethod)) {
      return res.status(400).json({
        message: "Invalid demo payment method",
      });
    }

    const booking = await Booking.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found",
      });
    }

    if (booking.status !== "Pending Payment") {
      return res.status(400).json({
        message: "Booking is not awaiting payment",
      });
    }

    const confirmed = await Booking.findOneAndUpdate({ _id: booking._id, status: "Pending Payment", ...withinHold() },
      { $set: { status: "Confirmed", paymentStatus: "Demo payment successful", paymentMethod,
        paymentId: `DEMO-${Date.now()}`, paidAt: new Date() },
        $push: { notifications: notification("booking_confirmed") } }, { returnDocument: "after" });
    if (!confirmed) return res.status(409).json({ message: "Booking is no longer awaiting payment." });

    return res.status(200).json({
      message: "Demo payment successful. No real money was charged.",
      booking: confirmed,
    });
  } catch (error) {
    console.error("Demo payment error:", error);
    return res.status(500).json({
      message: "Unable to complete demo payment",
    });
  }
};

// Create a Razorpay order
exports.createPaymentOrder = async (req, res) => {
  try {
    await expirePendingBookings();
    if (!razorpay) {
      return res.status(503).json({
        message:
          "Razorpay is not configured. Check the backend Test Mode keys and restart the server.",
      });
    }

    const booking = await Booking.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found",
      });
    }

    if (booking.status !== "Pending Payment") {
      return res.status(400).json({
        message: "Booking is not awaiting payment",
      });
    }

    if (!(await Booking.exists({ _id: booking._id, status: "Pending Payment", ...withinHold() })))
      return res.status(409).json({ message: "Booking has expired." });
    if (!Number.isFinite(booking.total) || booking.total <= 0) {
      return res.status(400).json({
        message: "Invalid booking amount",
      });
    }

    const amountInPaise = Math.round(booking.total * 100);

    const order = await razorpay.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt: `booking_${booking._id}`,
    });

    booking.razorpayOrderId = order.id;
    await booking.save();

    return res.status(201).json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    console.error("Create Razorpay order error:", error);
    return res.status(500).json({
      message: "Unable to create payment order",
    });
  }
};

// Verify a Razorpay payment
exports.verifyPayment = async (req, res) => {
  try {
    await expirePendingBookings();
    if (!razorpay || !process.env.RAZORPAY_KEY_SECRET) {
      return res.status(503).json({
        message: "Razorpay is not configured on the backend",
      });
    }

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (
      typeof razorpay_order_id !== "string" ||
      typeof razorpay_payment_id !== "string" ||
      typeof razorpay_signature !== "string"
    ) {
      return res.status(400).json({
        message: "Invalid payment verification details",
      });
    }

    const booking = await Booking.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found",
      });
    }

    if (
      (booking.status !== "Pending Payment" && !(booking.status === "Cancelled" && booking.expiredAt)) ||
      !booking.razorpayOrderId ||
      booking.razorpayOrderId !== razorpay_order_id
    ) {
      return res.status(400).json({
        message: "Invalid booking or payment order",
      });
    }

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const received = Buffer.from(razorpay_signature, "hex");
    const expected = Buffer.from(expectedSignature, "hex");

    if (
      received.length !== expected.length ||
      !crypto.timingSafeEqual(received, expected)
    ) {
      return res.status(400).json({
        message: "Payment signature verification failed",
      });
    }

    const payment = await razorpay.payments.fetch(razorpay_payment_id);

    if (
      payment.order_id !== booking.razorpayOrderId ||
      payment.currency !== "INR" ||
      payment.amount !== Math.round(booking.total * 100) ||
      payment.status !== "captured"
    ) {
      return res.status(400).json({
        message:
          "Payment is not captured or payment details do not match",
      });
    }

    const confirmed = await Booking.findOneAndUpdate({ _id: booking._id, status: "Pending Payment", ...withinHold() },
      { $set: { status: "Confirmed", paymentStatus: "Paid", paymentMethod: payment.method || "Razorpay",
        paymentId: razorpay_payment_id, paidAt: new Date() },
        $push: { notifications: { $each: [notification("booking_confirmed"), notification("payment_receipt")] } } },
      { returnDocument: "after" });
    if (!confirmed) {
      await expirePendingBookings();
      // A payment captured after expiry needs a refund review. Never reclaim a released room.
      await Booking.updateOne({ _id: booking._id, status: "Cancelled", paymentStatus: "Pending", expiredAt: { $ne: null } },
        { $set: { paymentStatus: "Paid", paymentMethod: payment.method || "Razorpay",
          paymentId: razorpay_payment_id, paidAt: new Date(),
          refund: { status: "Requested", reason: "Payment received after booking expired.", requestedAt: new Date(), updatedAt: new Date() } },
          $push: { notifications: notification("payment_receipt") } });
      return res.status(409).json({ message: "Booking expired. Contact support about the payment and refund." });
    }

    return res.status(200).json({
      message: "Test payment verified successfully",
      booking: confirmed,
    });
  } catch (error) {
    console.error("Verify Razorpay payment error:", error);
    return res.status(500).json({
      message: "Unable to verify payment",
    });
  }
};

// Download a receipt for this customer's paid booking.
exports.downloadInvoice = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid booking." });
    const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id })
      .populate("user", "name email").lean();
    if (!booking) return res.status(404).json({ message: "Booking not found." });
    if (!isReceiptEligible(booking)) return res.status(409).json({ message: "A receipt is available after payment." });
    const pdf = await buildInvoicePdf(booking, booking.user);
    res.type("application/pdf").set("Content-Disposition", 'attachment; filename="' + invoiceNumber(booking) + '.pdf"');
    return res.send(pdf);
  } catch (error) {
    console.error("Invoice generation failed:", error.message);
    return res.status(500).json({ message: "Unable to generate the invoice." });
  }
};
