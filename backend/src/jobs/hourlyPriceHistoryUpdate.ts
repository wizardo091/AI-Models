import cron from "node-cron";
import { UpdateHistory } from "../utils/HistoryUpdate";
import logger from "../config/logger";
import Token from "../models/Token";

const RESOLUTIONS = ["1", "5", "15", "30", "60"];

export function startHourlyPriceHistoryUpdate() {
  cron.schedule("* * * * *", async () => {
    logger.info("Starting minute price history update for last 3 minutes...");
    const tokens = await Token.find({});
    const now = Math.floor(Date.now() / 1000);
    const from = now - 3 * 60;
    const to = now;
    for (const token of tokens) {
      for (const res of RESOLUTIONS) {
        try {
          logger.info(`Updating last 75min for ${res} of ${token.tokenAddress}`);
          await UpdateHistory(token.tokenAddress, res, from, to);
          logger.info(`Updated last 75min for ${res} of ${token.tokenAddress}`);
        } catch (err) {
          logger.error(`Failed to update last 75min for ${res} of ${token.tokenAddress}:`, err);
        }
      }
    }
    logger.info("Finished hourly price history update.");
  });
} 