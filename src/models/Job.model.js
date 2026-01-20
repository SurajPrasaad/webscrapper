import mongoose from "mongoose";

const jobSchema = new mongoose.Schema(
  {
    title: String,
    company: String,
    location: String,
    jobType: String,
    applyUrl: { type: String, unique: true },
    source: String,
    scrapedAt: Date,
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Job = mongoose.model("Job", jobSchema);
