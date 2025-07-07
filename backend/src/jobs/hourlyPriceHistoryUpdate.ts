import cron from "node-cron";
import { UpdateHistory, RESOLUTIONS } from "../utils/HistoryUpdate";
import logger from "../config/logger";
import Token from "../models/TokenList";

export function startHourlyPriceHistoryUpdate() {
  cron.schedule("0 * * * *", async () => {
    logger.info("Starting hourly price history update for last hour...");
    const tokens = await Token.find({});
    const now = Math.floor(Date.now() / 1000);
    const from = now - 60 * 60;
    const to = now;
    for (const token of tokens) {
      for (const res of RESOLUTIONS) {
        try {
          logger.info(
            `Updating last hour for ${res} of ${token.contractAddress}`
          );
          await UpdateHistory(token.contractAddress, res, from, to);
          logger.info(
            `Updated last hour for ${res} of ${token.contractAddress}`
          );
        } catch (err) {
          logger.error(
            `Failed to update last hour for ${res} of ${token.contractAddress}:`,
            err
          );
        }
      }
    }
    logger.info("Finished hourly price history update.");
  });
}
