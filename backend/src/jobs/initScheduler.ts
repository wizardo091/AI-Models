import logger from "../config/logger";
import PriceHistory from "../models/PriceHistory";
import schedulerService from "../services/schedulerService";

/**
 * Initialize the MongoDB-based price history scheduler with tokens from the database
 */
export const initializePriceHistoryScheduler = async (): Promise<void> => {
  try {
    logger.info("Initializing price history scheduler...");

    // Find all unique token addresses from price history collection
    const priceHistories = await PriceHistory.distinct("tokenAddress");
    const tokenCount = priceHistories.length;
    logger.info(
      `Found ${tokenCount} unique tokens for price history scheduler`
    );

    // Process tokens in small batches to reduce memory consumption
    const batchSize = 2; // Process only 2 tokens at a time
    const totalBatches = Math.ceil(tokenCount / batchSize);

    logger.info(
      `Will process tokens in ${totalBatches} batches of ${batchSize}`
    );

    // Process each batch with delay between batches
    for (let batchIndex = 0; batchIndex < totalBatches; batchIndex++) {
      const start = batchIndex * batchSize;
      const end = Math.min(start + batchSize, tokenCount);
      const batchTokens = priceHistories.slice(start, end);

      logger.info(
        `Processing batch ${batchIndex + 1}/${totalBatches} with ${
          batchTokens.length
        } tokens`
      );

      // Add each token in the batch to the scheduler
      for (const tokenAddress of batchTokens) {
        try {
          await schedulerService.scheduleToken(tokenAddress);
          logger.info(`Added token ${tokenAddress} to price history scheduler`);
        } catch (error) {
          logger.error(
            `Failed to add token ${tokenAddress} to scheduler:`,
            error instanceof Error ? error.message : String(error)
          );
          // Continue with next token
        }
      }

      // Add delay between batches to allow memory to be released
      if (batchIndex < totalBatches - 1) {
        logger.info(
          `Completed batch ${
            batchIndex + 1
          }/${totalBatches}, waiting before next batch`
        );
        await new Promise((resolve) => setTimeout(resolve, 5000));
      }
    }

    // Start the scheduler service
    schedulerService.start();
    logger.info("Price history scheduler initialized and started");
  } catch (error) {
    logger.error(
      "Failed to initialize price history scheduler:",
      error instanceof Error ? error.message : String(error)
    );
  }
};
