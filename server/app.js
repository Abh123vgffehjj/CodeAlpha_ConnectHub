// app.js
// Configures the Express application: middleware, routes, security, static files.
// Kept separate from server.js so it can be imported directly in tests later.

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const mongoSanitize = require("express-mongo-sanitize");
const path = require("path");

const { notFound, errorHandler } = require("./middleware/errorHandler");
const { generalLimiter } = require("./middleware/rateLimiter");

const authRoutes = require("./routes/authRoutes");
const meetingRoutes = require("./routes/meetingRoutes");
const fileRoutes = require("./routes/fileRoutes");

const app = express();

// --- Security middleware ---
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }, // allow uploaded files to be fetched by the frontend origin
  })
);

// --- CORS ---
// CLIENT_URL can be a comma-separated list to support multiple deployed frontends (e.g. local + Vercel)
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((url) => url.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. curl, mobile apps, server-to-server)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  })
);

// --- Body parsing & logging ---
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(mongoSanitize()); // strips $ and . operators from req.body/query/params to prevent NoSQL injection

if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// --- Rate limiting (applied to all /api routes) ---
app.use("/api", generalLimiter);

// --- Static file serving for uploaded files ---
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// --- Health check (useful for Render deployment checks) ---
app.get("/api/health", (req, res) => {
  res.status(200).json({ success: true, message: "Server is healthy", timestamp: new Date() });
});

// --- API routes ---
app.use("/api/auth", authRoutes);
app.use("/api/meeting", meetingRoutes);
app.use("/api/files", fileRoutes);

// --- 404 + error handling (must be last) ---
app.use(notFound);
app.use(errorHandler);

module.exports = app;
