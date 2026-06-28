// controllers/authController.js
// Handles user registration, login, fetching profile, and logout.

const jwt = require("jsonwebtoken");
const User = require("../models/User");

/**
 * Signs a JWT for a given user id.
 */
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

// @route   POST /api/auth/register
// @desc    Create a new user account
// @access  Public
const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const user = await User.create({ name, email, password });
    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: "Account created successfully.",
      data: { user, token },
    });
  } catch (error) {
    next(error);
  }
};

// @route   POST /api/auth/login
// @desc    Authenticate a user and return a JWT
// @access  Public
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Explicitly select password since it's excluded by default in the schema
    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: "Logged in successfully.",
      data: { user, token },
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/auth/profile
// @desc    Get the currently authenticated user's profile
// @access  Private
const getProfile = async (req, res, next) => {
  try {
    // req.user is set by the `protect` middleware
    res.status(200).json({
      success: true,
      data: { user: req.user },
    });
  } catch (error) {
    next(error);
  }
};

// @route   POST /api/auth/logout
// @desc    Logout the user.
// @access  Private
// Note: Since this app uses stateless JWTs stored client-side, "logout" is
// primarily a client-side action (deleting the stored token). This endpoint
// exists so the frontend has a consistent API to call, and so a future
// upgrade to refresh-token/cookie-based auth or a token blacklist can hook in here.
const logout = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      message: "Logged out successfully. Please remove the token client-side.",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, getProfile, logout, generateToken };
