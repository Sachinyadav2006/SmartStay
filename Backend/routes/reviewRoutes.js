
const express = require("express");
const router = express.Router();

const {
  createReview,
  getHotelReviews,
  getMyReviews,
  updateReview,
  deleteReview,
} = require("../controllers/reviewController");

const authMiddleware = require("../middleware/authMiddleware");

// Create a review
router.post("/", authMiddleware, createReview);

// Get reviews for a particular hotel
router.get("/hotel/:hotelName", getHotelReviews);

// Get logged-in customer's reviews
router.get("/my-reviews", authMiddleware, getMyReviews);

// Update own review
router.patch("/:reviewId", authMiddleware, updateReview);

// Delete own review
router.delete("/:reviewId", authMiddleware, deleteReview);

module.exports = router;
