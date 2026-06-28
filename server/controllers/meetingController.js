// controllers/meetingController.js
// Handles meeting creation, joining, and retrieval.

const { v4: uuidv4 } = require("uuid");
const Meeting = require("../models/Meeting");

// @route   POST /api/meeting/create
// @desc    Create a new meeting room
// @access  Private
const createMeeting = async (req, res, next) => {
  try {
    const { title } = req.body;

    // Generate a short, URL-friendly room ID (e.g. "a1b2c3d4")
    const roomId = uuidv4().split("-")[0];

    const meeting = await Meeting.create({
      roomId,
      title: title || "Untitled Meeting",
      host: req.user._id,
      participants: [{ user: req.user._id }],
    });

    res.status(201).json({
      success: true,
      message: "Meeting created successfully.",
      data: { meeting },
    });
  } catch (error) {
    next(error);
  }
};

// @route   POST /api/meeting/join
// @desc    Join an existing meeting by roomId
// @access  Private
const joinMeeting = async (req, res, next) => {
  try {
    const { roomId } = req.body;

    const meeting = await Meeting.findOne({ roomId });
    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: "Meeting not found. Please check the Room ID.",
      });
    }

    if (!meeting.isActive) {
      return res.status(400).json({
        success: false,
        message: "This meeting has already ended.",
      });
    }

    // Avoid duplicate participant entries
    const alreadyJoined = meeting.participants.some(
      (p) => p.user.toString() === req.user._id.toString()
    );

    if (!alreadyJoined) {
      meeting.participants.push({ user: req.user._id });
      await meeting.save();
    }

    res.status(200).json({
      success: true,
      message: "Joined meeting successfully.",
      data: { meeting },
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/meeting/:roomId
// @desc    Get meeting details by roomId
// @access  Private
const getMeeting = async (req, res, next) => {
  try {
    const { roomId } = req.params;

    const meeting = await Meeting.findOne({ roomId })
      .populate("host", "name email avatar")
      .populate("participants.user", "name email avatar");

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: "Meeting not found.",
      });
    }

    res.status(200).json({
      success: true,
      data: { meeting },
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/meeting/recent/list
// @desc    Get the logged-in user's recent meetings (as host or participant)
// @access  Private
const getRecentMeetings = async (req, res, next) => {
  try {
    const meetings = await Meeting.find({
      $or: [{ host: req.user._id }, { "participants.user": req.user._id }],
    })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate("host", "name email avatar");

    res.status(200).json({
      success: true,
      data: { meetings },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { createMeeting, joinMeeting, getMeeting, getRecentMeetings };
