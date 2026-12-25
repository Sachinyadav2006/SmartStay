const express = require("express");
const { getPublicHotels, getPriceCalendar, getAvailability } = require("../controllers/publicHotelController");

const router = express.Router();

router.get("/", getPublicHotels);
router.get("/:id/calendar", getPriceCalendar);
router.get("/:id/availability", getAvailability);

module.exports = router;
