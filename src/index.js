import mongoose from "mongoose";
import dotenv from "dotenv";
import { startCron } from "./cron/scrapeJobs.cron.js";
import logger from "./utils/logger.js";

dotenv.config();

// Validate ENV
if (!process.env.MONGO_URI) {
  logger.error("❌ MONGO_URI is missing in environment variables");
  process.exit(1);
}

// MongoDB connection options
const mongoOptions = {
  autoIndex: true,
  serverSelectionTimeoutMS: 5000,
};

// Connect to MongoDB
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, mongoOptions);

    logger.info("✅ MongoDB connected successfully");

    // Start cron jobs only after DB connection
    startCron();
    logger.info("🕒 Cron jobs started");
  } catch (error) {
    logger.error("❌ MongoDB connection failed", error);
    process.exit(1);
  }
};

// MongoDB event listeners
mongoose.connection.on("disconnected", () => {
  logger.warn("⚠️ MongoDB disconnected");
});

mongoose.connection.on("error", (err) => {
  logger.error("🔥 MongoDB error", err);
});

// Graceful shutdown
const shutdown = async (signal) => {
  logger.info(`📴 Received ${signal}. Closing MongoDB connection...`);
  await mongoose.connection.close();
  logger.info("✅ MongoDB connection closed");
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

// Initialize
connectDB();
