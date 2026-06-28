// routes/authRoutes.js
const express = require("express");
const router = express.Router();

const { register, login, getProfile, logout } = require("../controllers/authController");
const { protect } = require("../middleware/auth");
const { registerValidation, loginValidation } = require("../middleware/validators");
const { authLimiter } = require("../middleware/rateLimiter");

router.post("/register", authLimiter, registerValidation, register);
router.post("/login", authLimiter, loginValidation, login);
router.get("/profile", protect, getProfile);
router.post("/logout", protect, logout);

module.exports = router;
