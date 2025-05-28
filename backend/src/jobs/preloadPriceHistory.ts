import { UpdateHistory } from "../utils/HistoryUpdate";
import logger from "../config/logger";
import Token from "../models/Token";

const RESOLUTIONS = ["1", "5", "15", "30", "60", "240", "D", "W", "M"];

export async function preloadAllPriceHistory() {
  logger.info("Preloading all price history data...");
  const tokens = await Token.find({});
  for (const token of tokens) {
    for (const res of RESOLUTIONS) {
      try {
        logger.info(`Preloading ${res} for ${token.tokenAddress}`);
        await UpdateHistory(token.tokenAddress, res);
        logger.info(`Preloaded ${res} for ${token.tokenAddress}`);
      } catch (err) {
        logger.error(`Failed to preload ${res} for ${token.tokenAddress}:`, err);
      }
    }
  }
  logger.info("Finished preloading all price history data.");
} 