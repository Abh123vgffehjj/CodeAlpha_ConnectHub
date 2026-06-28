// routes/meetingRoutes.js
const express = require("express");
const router = express.Router();

const {
  createMeeting,
  joinMeeting,
  getMeeting,
  getRecentMeetings,
} = require("../controllers/meetingController");
const { protect } = require("../middleware/auth");
const {
  createMeetingValidation,
  joinMeetingValidation,
} = require("../middleware/validators");

router.post("/create", protect, createMeetingValidation, createMeeting);
router.post("/join", protect, joinMeetingValidation, joinMeeting);
router.get("/recent/list", protect, getRecentMeetings);
router.get("/:roomId", protect, getMeeting);

module.exports = router;
