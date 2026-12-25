


const express = require("express");
const router = express.Router();

const authController = require("../controllers/authcontrollers");
const {
  signup,
  login,
  checkAuth,
} = authController;

const authMiddleware = require("../middleware/authMiddleware");

router.post("/signup", signup);
router.post("/login", login);

// Profile APIs
router.get("/profile", authMiddleware, authController.getProfile);
router.patch("/profile", authMiddleware, authController.updateProfile);

// Authentication check
router.get("/check", authMiddleware, checkAuth);

module.exports = router;
