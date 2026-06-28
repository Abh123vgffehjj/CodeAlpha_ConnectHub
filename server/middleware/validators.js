// middleware/validators.js
// Defines reusable validation rule sets using express-validator,
// plus a helper that turns validation errors into a clean 400 response.

const { body, validationResult } = require("express-validator");

/**
 * Runs after a validator chain. If any rule failed, responds with 400
 * and a list of field-level error messages. Otherwise calls next().
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

const registerValidation = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Name is required")
    .isLength({ min: 2, max: 50 })
    .withMessage("Name must be between 2 and 50 characters"),
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Please provide a valid email address")
    .normalizeEmail(),
  body("password")
    .notEmpty()
    .withMessage("Password is required")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters long"),
  handleValidationErrors,
];

const loginValidation = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Please provide a valid email address")
    .normalizeEmail(),
  body("password").notEmpty().withMessage("Password is required"),
  handleValidationErrors,
];

const createMeetingValidation = [
  body("title")
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage("Title cannot exceed 100 characters"),
  handleValidationErrors,
];

const joinMeetingValidation = [
  body("roomId")
    .trim()
    .notEmpty()
    .withMessage("Room ID is required")
    .isLength({ min: 4, max: 20 })
    .withMessage("Invalid room ID format"),
  handleValidationErrors,
];

module.exports = {
  registerValidation,
  loginValidation,
  createMeetingValidation,
  joinMeetingValidation,
  handleValidationErrors,
};
