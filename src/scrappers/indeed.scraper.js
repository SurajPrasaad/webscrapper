import axios from "axios";
import * as cheerio from "cheerio";
import { Job } from "../models/Job.model.js";
import logger from "../utils/logger.js";

export const scrapeIndeed = async () => {
  const { data } = await axios.get(
    "https://in.indeed.com/jobs?q=developer&l=india",
    {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120",
      },
    }
  );

  const $ = cheerio.load(data);

  const jobs = [];

  $(".job_seen_beacon").each((_, el) => {
    jobs.push({
      title: $(el).find("h2 span").text(),
      company: $(el).find(".companyName").text(),
      location: $(el).find(".companyLocation").text(),
      applyUrl: "https://in.indeed.com" + $(el).find("a").attr("href"),
      jobType: "Full-time",
      source: "Indeed",
      scrapedAt: new Date(),
    });
  });

  for (const job of jobs) {
    await Job.updateOne(
      { applyUrl: job.applyUrl },
      { $set: job, isActive: true },
      { upsert: true }
    );
  }

  logger.info(`Indeed scraped: ${jobs.length} jobs`);
};

const run = async () => {
  try {
    const mongoose = (await import("mongoose")).default;
    await mongoose.connect(process.env.MONGO_URI);
    await scrapeIndeed();
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    logger.error("Indeed scraper failed", error);
    process.exit(1);
  }
};

run();
