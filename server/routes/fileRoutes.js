// routes/fileRoutes.js
const express = require("express");
const router = express.Router();

const { uploadFile, getFilesByRoom } = require("../controllers/fileController");
const { protect } = require("../middleware/auth");
const upload = require("../middleware/upload");
const { uploadLimiter } = require("../middleware/rateLimiter");

router.post("/upload", protect, uploadLimiter, upload.single("file"), uploadFile);
router.get("/:roomId", protect, getFilesByRoom);

module.exports = router;
