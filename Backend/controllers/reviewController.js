
const mongoose = require("mongoose");
const Review = require("../models/Review");
const Hotel = require("../models/Hotel");

// 1. Create Review
const createReview = async (req, res) => {
  try {
    const { hotelName, hotelId, rating, comment } = req.body;

    if (
      typeof hotelName !== "string" ||
      !hotelName.trim() ||
      rating === undefined ||
      typeof comment !== "string" ||
      !comment.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Hotel name, rating and comment are required",
      });
    }

    const numericRating = Number(rating);

    if (
      !Number.isInteger(numericRating) ||
      numericRating < 1 ||
      numericRating > 5
    ) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5",
      });
    }

    if (comment.trim().length < 3 || comment.trim().length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Comment must contain 3 to 1000 characters",
      });
    }

    const userId = req.user?.id || req.user?._id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated",
      });
    }

    let matchedHotel = null;
    if (hotelId) {
      if (!mongoose.isValidObjectId(hotelId)) return res.status(400).json({ message: "Invalid hotel." });
      matchedHotel = await Hotel.findOne({ _id: hotelId, status: "Active" }).select("_id hotelName").lean();
      if (!matchedHotel) return res.status(404).json({ message: "Hotel not found." });
    } else {
      const escapedName = hotelName.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const matchingHotels = await Hotel.find({ hotelName: { $regex: `^${escapedName}$`, $options: "i" } })
        .select("_id hotelName").limit(2).lean();
      if (matchingHotels.length === 1) matchedHotel = matchingHotels[0];
    }
    const review = await Review.create({
      user: userId,
      hotelName: matchedHotel?.hotelName || hotelName.trim(),
      ...(matchedHotel ? { hotelId: matchedHotel._id } : {}),
      rating: numericRating,
      comment: comment.trim(),
    });

    return res.status(201).json({
      success: true,
      message: "Review submitted successfully",
      review,
    });
  } catch (error) {
    console.error("CREATE REVIEW ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 2. Get Reviews by Hotel Name
const getHotelReviews = async (req, res) => {
  try {
    const hotelName = req.params.hotelName || req.params.hotelId;

    if (!hotelName?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Hotel name is required",
      });
    }

    const escapedName = hotelName.trim().replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    const reviews = await Review.find({
      hotelName: { $regex: `^${escapedName}$`, $options: "i" },
    })
      .populate("user", "name")
      .sort({ createdAt: -1 });

    const averageRating = reviews.length
      ? reviews.reduce((sum, review) => sum + review.rating, 0) /
        reviews.length
      : 0;

    return res.status(200).json({
      success: true,
      totalReviews: reviews.length,
      averageRating: Number(averageRating.toFixed(1)),
      reviews,
    });
  } catch (error) {
    console.error("GET HOTEL REVIEWS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 3. Get My Reviews
const getMyReviews = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated",
      });
    }

    const reviews = await Review.find({ user: userId })
      .populate("user", "name")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      totalReviews: reviews.length,
      reviews,
    });
  } catch (error) {
    console.error("GET MY REVIEWS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 4. Update Own Review
const updateReview = async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const userId = req.user?.id || req.user?._id;
    const { reviewId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid review ID",
      });
    }

    const review = await Review.findOne({
      _id: reviewId,
      user: userId,
    });

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found",
      });
    }

    if (rating !== undefined) {
      const numericRating = Number(rating);

      if (
        !Number.isInteger(numericRating) ||
        numericRating < 1 ||
        numericRating > 5
      ) {
        return res.status(400).json({
          success: false,
          message: "Rating must be between 1 and 5",
        });
      }

      review.rating = numericRating;
    }

    if (comment !== undefined) {
      if (
        typeof comment !== "string" ||
        comment.trim().length < 3 ||
        comment.trim().length > 1000
      ) {
        return res.status(400).json({
          success: false,
          message: "Comment must contain 3 to 1000 characters",
        });
      }

      review.comment = comment.trim();
    }

    await review.save();

    return res.status(200).json({
      success: true,
      message: "Review updated successfully",
      review,
    });
  } catch (error) {
    console.error("UPDATE REVIEW ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 5. Delete Own Review
const deleteReview = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const { reviewId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid review ID",
      });
    }

    const review = await Review.findOneAndDelete({
      _id: reviewId,
      user: userId,
    });

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Review deleted successfully",
    });
  } catch (error) {
    console.error("DELETE REVIEW ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  createReview,
  getHotelReviews,
  getMyReviews,
  updateReview,
  deleteReview,
};
