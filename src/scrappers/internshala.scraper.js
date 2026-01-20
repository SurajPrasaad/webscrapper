import puppeteer from "puppeteer";
import { Job } from "../models/Job.model.js";
import logger from "../utils/logger.js";
import mongoose from "mongoose";

export const scrapeInternshala = async () => {
  const browser = await puppeteer.launch({
    headless: true,
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--disable-gpu",
    ],
  });

  const page = await browser.newPage();
  await page.setUserAgent(
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36"
  );

  await page.goto("https://internshala.com/jobs", {
    waitUntil: "networkidle2",
  });

  await page.waitForSelector(".individual_internship");

  const jobs = await page.evaluate(() => {
    return Array.from(
      document.querySelectorAll(".individual_internship")
    ).map((job) => ({
      title: job.querySelector(".job-title")?.innerText.trim(),
      company: job.querySelector(".company-name")?.innerText.trim(),
      location:
        job.querySelector(".locations")?.innerText.trim() || "Remote",
      applyUrl:
        "https://internshala.com" +
        job.querySelector("a")?.getAttribute("href"),
      jobType: job.innerText.includes("Internship")
        ? "Internship"
        : "Full-time",
      source: "Internshala",
      scrapedAt: new Date(),
    }));
  });

  for (const job of jobs) {
    await Job.updateOne(
      { applyUrl: job.applyUrl },
      { $set: job, isActive: true },
      { upsert: true }
    );
  }

  logger.info(`Internshala scraped: ${jobs.length} jobs`);
  await browser.close();
};

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    await scrapeInternshala();
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    logger.error("Internshala scraper failed", error);
    process.exit(1);
  }
};

run();
