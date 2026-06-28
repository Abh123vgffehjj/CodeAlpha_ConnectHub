// middleware/auth.js
// Protects REST routes by verifying the JWT sent in the Authorization header.

const jwt = require("jsonwebtoken");
const User = require("../models/User");

/**
 * Express middleware: verifies the JWT and attaches the authenticated
 * user (without password) to req.user. Responds with 401 if missing/invalid.
 */
const protect = async (req, res, next) => {
  try {
    let token;

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Not authorized. No token provided.",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Not authorized. User no longer exists.",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Not authorized. Token failed or expired.",
    });
  }
};

/**
 * Verifies a JWT for Socket.io connections (passed via handshake auth).
 * Returns the decoded payload or null if invalid.
 */
const verifySocketToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return null;
  }
};

module.exports = { protect, verifySocketToken };
