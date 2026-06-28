// controllers/fileController.js
// Handles file upload and retrieval for meeting file sharing.

const SharedFile = require("../models/SharedFile");

// @route   POST /api/files/upload
// @desc    Upload a file and associate it with a meeting room
// @access  Private
const uploadFile = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file was uploaded.",
      });
    }

    const { roomId } = req.body;
    if (!roomId) {
      return res.status(400).json({
        success: false,
        message: "roomId is required to share a file.",
      });
    }

    const fileUrl = `/uploads/${req.file.filename}`;

    const sharedFile = await SharedFile.create({
      filename: req.file.filename,
      originalName: req.file.originalname,
      url: fileUrl,
      mimeType: req.file.mimetype,
      size: req.file.size,
      uploader: req.user._id,
      uploaderName: req.user.name,
      roomId,
    });

    res.status(201).json({
      success: true,
      message: "File uploaded successfully.",
      data: { file: sharedFile },
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/files/:roomId
// @desc    Get all files shared in a specific meeting room
// @access  Private
const getFilesByRoom = async (req, res, next) => {
  try {
    const { roomId } = req.params;

    const files = await SharedFile.find({ roomId }).sort({ uploadedAt: -1 });

    res.status(200).json({
      success: true,
      data: { files },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { uploadFile, getFilesByRoom };
