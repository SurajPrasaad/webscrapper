import cron from "node-cron";
import { fork } from "child_process";
import path from "path";
import logger from "../utils/logger.js";

const runScraper = (relativePath) => {
  return new Promise((resolve, reject) => {
    const filePath = path.resolve(relativePath);

    logger.info(`Starting scraper: ${filePath}`);

    const child = fork(filePath, {
      env: process.env,
      stdio: "inherit",
    });

    child.on("exit", (code) => {
      if (code === 0) {
        logger.info(`Scraper finished: ${filePath}`);
        resolve();
      } else {
        reject(new Error(`${filePath} exited with code ${code}`));
      }
    });

    child.on("error", reject);
  });
};

export const startCron = () => {
  logger.info(`Cron job scheduled: ${process.env.CRON_SCHEDULE}`);

  cron.schedule(process.env.CRON_SCHEDULE, async () => {
    logger.info("Cron job started");

    try {
      await Promise.all([
        runScraper("src/scrappers/internshala.scraper.js"),
        runScraper("src/scrappers/indeed.scraper.js"),
        runScraper("src/services/cleanup.service.js"),
      ]);

      logger.info("Cron job finished successfully");
    } catch (err) {
      logger.error("Cron failed", err);
    }
  });
};
