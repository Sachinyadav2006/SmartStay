
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
  createBooking,
  getMyBookings,
  cancelBooking,
  confirmDemoPayment,
  createPaymentOrder,
  verifyPayment,
  digitalCheckIn,
  downloadInvoice,
} = require("../controllers/bookingController");

router.post("/", authMiddleware, createBooking);
router.get("/my", authMiddleware, getMyBookings);
router.get("/:id/invoice", authMiddleware, downloadInvoice);
router.patch("/:id/cancel", authMiddleware, cancelBooking);
router.patch("/:id/digital-check-in", authMiddleware, digitalCheckIn);
router.post("/:id/demo-payment", authMiddleware, confirmDemoPayment);
router.post("/:id/create-payment-order", authMiddleware, createPaymentOrder);
router.post("/:id/verify-payment", authMiddleware, verifyPayment);

module.exports = router;
