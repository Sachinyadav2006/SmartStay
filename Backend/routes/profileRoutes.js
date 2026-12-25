
const express = require("express");
const router = express.Router();

const {
  getProfile,
  updateProfile,
} = require("../controllers/profileController");

const authMiddleware = require("../middleware/authMiddleware");

// Dono routes ke liye login required hai
router.get("/", authMiddleware, getProfile);
router.patch("/", authMiddleware, updateProfile);

module.exports = router;
