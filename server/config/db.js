// config/db.js
// Handles the connection to MongoDB Atlas using Mongoose.

const mongoose = require("mongoose");

/**
 * Connects to MongoDB using the URI stored in environment variables.
 * Exits the process if the connection fails, since the app cannot
 * function without a database connection.
 */
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB connection error: ${error.message}`);
    // Exit with failure — there is no point running the server without a DB.
    process.exit(1);
  }
};

module.exports = connectDB;
