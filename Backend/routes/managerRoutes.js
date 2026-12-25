const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const managerController = require("../controllers/managerController");
const roomController = require("../controllers/roomController");
const staffController = require("../controllers/staffController");
const supportMessageController = require("../controllers/supportMessageController");
const operations = require("../controllers/managerOperationsController");

const router = express.Router();

router.use(authMiddleware, authorizeRoles("manager", "admin"));

router.get("/dashboard", managerController.getDashboardSummary);
router.get("/hotels", managerController.getHotels);
router.post("/hotels", managerController.createHotel);
router.patch("/hotels/:id", managerController.updateHotel);
router.patch("/hotels/:id/status", managerController.updateHotelStatus);
router.delete("/hotels/:id", managerController.deleteHotel);
router.get("/bookings", managerController.getBookings);
router.post("/bookings", managerController.createBooking);
router.patch("/bookings/:id/status", managerController.updateBookingStatus);
router.get("/customers", managerController.getCustomers);
router.get("/rooms", roomController.getRooms);
router.post("/rooms", roomController.createRoom);
router.patch("/rooms/:id", roomController.updateRoom);
router.delete("/rooms/:id", roomController.deleteRoom);
router.get("/staff", staffController.getStaff);
router.post("/staff", staffController.createStaff);
router.patch("/staff/:id", staffController.updateStaff);
router.delete("/staff/:id", staffController.deleteStaff);
router.get("/support-messages", supportMessageController.getSupportInbox);
router.post("/support-messages/:customerId", supportMessageController.replyToCustomer);
router.get("/notifications", operations.getNotifications);
router.post("/notifications/read", operations.markNotificationsRead);
router.get("/reviews", operations.getReviews);
router.patch("/reviews/:id/reply", operations.replyReview);
router.get("/calendar", operations.getCalendar);
router.get("/reports", operations.getReport);
router.get("/payments", operations.getPayments);
router.patch("/payments/:id/refund", operations.updateRefund);

module.exports = router;
