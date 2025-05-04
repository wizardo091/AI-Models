import cron from "node-cron";
import logger from "../config/logger";
import priceHistoryService from "../services/priceHistory.service";
import PriceHistory from "../models/PriceHistory";
import Token from "src/models/Token";
import connectDB from "src/utils/database";
import tokenService from "../services/tokenService";

/**
 * Background job to update price history cache
 * - Runs every hour
 * - Identifies most frequently accessed tokens from recent requests
 * - Updates their price history cache
 */
class PriceCacheUpdater {
  private isRunning: boolean = false;
  private popularTokenAddresses: string[] = [];
  private CACHE_CLEANUP_DAYS = 7; // Days to keep infrequently accessed data

  constructor() {
    // Default popular tokens - these will always be kept updated
    // Add your most commonly traded tokens here

    logger.info("PriceCacheUpdater initialized with default popular tokens");
  }

  /**
   * Start the background job
   */
  public start(): void {
    try {
      // Run update job every 5 minutes

      cron.schedule("*/5 * * * *", async () => {
        try {
          await this.runJob();
        } catch (error) {
          logger.error("Uncaught error in price cache update cron job:", error);
        }
      });

      logger.info("Price cache update job scheduled");
    } catch (error) {
      logger.error("Failed to start price cache update job:", error);
    }
  }

  /**
   * Run the update job once
   */
  public async runJob(): Promise<void> {
    if (this.isRunning) {
      logger.info("Price cache update job already running, skipping");
      return;
    }

    this.isRunning = true;
    logger.info("Starting price cache update job");

    try {
      // Fetch token addresses from the database
      let TokenListAddresses: any[] = await tokenService.getAllTokens();
      try {
        logger.info(
          `Found ${TokenListAddresses.length} tokens to update price chart`
        );
      } catch (error) {
        logger.error("Failed to fetch tokens from database:", error);
        TokenListAddresses = [];
      }

      for (const tokenAddress of TokenListAddresses) {
        try {
          logger.info(
            `Updating cache for token: ${tokenAddress.contractAddress}`
          );

          await this.forceUpdateToken(tokenAddress.contractAddress);
          logger.info(`Successfully updated cache for token: ${tokenAddress}`);

          // Small delay to avoid overwhelming the blockchain node
          await new Promise((resolve) => setTimeout(resolve, 2000));
        } catch (error) {
          logger.error(
            `Error updating cache for token ${tokenAddress.contractAddress}:`,
            error instanceof Error ? error.message : String(error)
          );
          // Continue with next token
        }
      }

      logger.info("Price cache update job completed successfully");
    } catch (error) {
      logger.error(
        "Error in price cache update job:",
        error instanceof Error ? error.stack : String(error)
      );
    } finally {
      this.isRunning = false;
      logger.info(
        "Price cache update job finished, status reset to not running"
      );
    }
  }

  public async forceUpdateToken(tokenAddress: string): Promise<void> {
    try {
      logger.info(`Starting force update for token: ${tokenAddress}`);

      const now = Math.floor(Date.now() / 1000);

      // Define resolution-specific time ranges
      const timeRanges = {
        "1": { from: now - 20000, to: now }, // 1min: ~5.5 hours
        "5": { from: now - 100000, to: now }, // 5min: ~1.15 days
        "15": { from: now - 300000, to: now }, // 15min: ~3.5 days
        "30": { from: now - 600000, to: now }, // 30min: ~7 days
        "60": { from: now - 1200000, to: now }, // 1hour: ~14 days
        "240": { from: now - 4800000, to: now }, // 4hour: ~55 days
        D: { from: now - 365 * 24 * 60 * 60, to: now }, // 1day: 1 year
        W: { from: 1547078400, to: now }, // 1week: since Jan 2019
        M: { from: 880934400, to: now }, // 1month: since 1997
      };

      // We'll make a request for each common resolution to ensure all resolution caches are updated
      const resolutions = ["1", "5", "15", "30", "60", "240", "D", "W", "M"];

      for (const resolution of resolutions) {
        try {
          logger.info(
            `Processing resolution ${resolution} for token ${tokenAddress}`
          );

          const timeRange = timeRanges[resolution as keyof typeof timeRanges];

          logger.info(
            `Time range for resolution ${resolution}: from=${timeRange.from}, to=${timeRange.to}`
          );

          // Get the history data with resolution-specific time range
          logger.info(
            `Fetching price history data for token ${tokenAddress} at resolution ${resolution}`
          );

          const historyData = await priceHistoryService.getHistory(
            tokenAddress,
            timeRange.from,
            timeRange.to,
            resolution
          );

          if (!historyData) {
            logger.warn(
              `No history data returned for ${tokenAddress} at resolution ${resolution}`
            );
            continue;
          }

          logger.info(
            `Retrieved ${
              historyData?.t?.length || 0
            } data points for ${tokenAddress} at resolution ${resolution}`
          );

          // Save the data to the database
          logger.info(
            `Saving to database: token=${tokenAddress}, resolution=${resolution}`
          );

          try {
            await PriceHistory.findOneAndUpdate(
              { tokenAddress, resolution },
              {
                tokenAddress,
                resolution,
                historyData,
              },
              { upsert: true, new: true }
            );

            logger.info(
              `Successfully updated cache for ${tokenAddress} at resolution ${resolution}`
            );
          } catch (dbError) {
            logger.error(
              `Database error when saving ${tokenAddress} at resolution ${resolution}:`,
              dbError instanceof Error ? dbError.message : String(dbError)
            );
            // Continue with next resolution despite DB error
          }
        } catch (resError) {
          logger.error(
            `Error processing resolution ${resolution} for token ${tokenAddress}:`,
            resError instanceof Error ? resError.message : String(resError)
          );
          // Continue with next resolution
        }
      }

      logger.info(
        `Completed force update for all resolutions of token: ${tokenAddress}`
      );
    } catch (error) {
      logger.error(
        `Fatal error forcing update for token ${tokenAddress}:`,
        error instanceof Error
          ? { message: error.message, stack: error.stack }
          : String(error)
      );
      throw error;
    }
  }
}

// Export a singleton instance
const priceCacheUpdater = new PriceCacheUpdater();
export default priceCacheUpdater;
