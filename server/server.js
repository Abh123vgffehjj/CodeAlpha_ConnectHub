// server.js
// Entry point: loads env vars, connects to MongoDB, starts the HTTP server,
// and attaches Socket.io for real-time features.

require("dotenv").config();

const http = require("http");
const { Server } = require("socket.io");

const app = require("./app");
const connectDB = require("./config/db");
const initSocket = require("./socket/socketHandler");

const PORT = process.env.PORT || 5000;

// Connect to MongoDB before accepting traffic
connectDB();

// Create a raw HTTP server so Socket.io can share the same port as Express
const server = http.createServer(app);

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((url) => url.trim());

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
    credentials: true,
  },
  // Reasonable timeouts for video-call-style persistent connections
  pingTimeout: 60000,
});

// Wire up all socket event listeners (signaling, chat, whiteboard, etc.)
initSocket(io);

server.listen(PORT, () => {
  console.log(`🚀 Server running in ${process.env.NODE_ENV || "development"} mode on port ${PORT}`);
});

// Graceful shutdown handling
process.on("unhandledRejection", (err) => {
  console.error(`❌ Unhandled Rejection: ${err.message}`);
  server.close(() => process.exit(1));
});
