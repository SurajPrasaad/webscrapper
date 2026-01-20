import { Job } from "../models/Job.model.js";
import logger from "../utils/logger.js";

export const cleanupExpiredJobs = async () => {
  const expiryDate = new Date();
  expiryDate.setDate(
    expiryDate.getDate() - Number(process.env.JOB_EXPIRY_DAYS || 30)
  );

  const result = await Job.deleteMany({
    scrapedAt: { $lt: expiryDate },
  });

  logger.warn(`Expired jobs removed: ${result.deletedCount}`);
};

const run = async () => {
  try {
    const mongoose = (await import("mongoose")).default;
    await mongoose.connect(process.env.MONGO_URI);
    await cleanupExpiredJobs();
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    logger.error("Cleanup service failed", error);
    process.exit(1);
  }
};

run();
