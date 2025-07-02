import { UpdateHistory } from "../utils/HistoryUpdate";
import logger from "../config/logger";
import Token from "../models/TokenList";

const RESOLUTIONS = ["1", "5", "15", "30", "60", "240", "D", "W", "M"];

export async function preloadAllPriceHistory() {
  logger.info("Preloading all price history data...");
  const tokens = await Token.find({});
  for (const token of tokens) {
    for (const res of RESOLUTIONS) {
      try {
        logger.info(`Preloading ${res} for ${token.contractAddress}`);
        await UpdateHistory(token.contractAddress, res);
        logger.info(`Preloaded ${res} for ${token.contractAddress}`);
      } catch (err) {
        logger.error(
          `Failed to preload ${res} for ${token.contractAddress}:`,
          err
        );
      }
    }
  }
  logger.info("Finished preloading all price history data.");
}
