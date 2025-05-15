import logger from "../config/logger";
import PriceHistory from "../models/PriceHistory";
import { addTokenToAllQueues } from "./priceHistoryQueue";

/**
 * Initialize all price history queues with tokens from the database
 */
export const initializePriceHistoryQueues = async (): Promise<void> => {
  try {
    logger.info("Initializing price history queues...");

    // Find all unique token addresses from price history collection
    const priceHistories = await PriceHistory.distinct("tokenAddress");
    logger.info(
      `Found ${priceHistories.length} unique tokens for price history queues`
    );

    // Add each token to the queues
    for (const tokenAddress of priceHistories) {
      try {
        await addTokenToAllQueues(tokenAddress);
        logger.info(`Added token ${tokenAddress} to price history queues`);
      } catch (error) {
        logger.error(
          `Failed to add token ${tokenAddress} to queues:`,
          error instanceof Error ? error.message : String(error)
        );
        // Continue with next token
      }
    }

    logger.info("Price history queues initialization complete");
  } catch (error) {
    logger.error(
      "Failed to initialize price history queues:",
      error instanceof Error ? error.message : String(error)
    );
  }
};
