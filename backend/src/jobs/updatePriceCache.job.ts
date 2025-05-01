import cron from "node-cron";
import logger from "../config/logger";
import priceHistoryService from "../services/priceHistory.service";
import PriceHistory from "../models/PriceHistory";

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
    this.popularTokenAddresses = [
      "0x61D9B582b7a9704479825bfFAbea036cE267f5CF",
      "0x9771373ea5477b8D2C308D8071EF064C0c442605",
      "0xcD01CD3376C1BBb4785e2EEBC8829F38aa67BdE4",
      "0x02615D15eB01D9c081EA0365D63A88E04E255b4e",
      "0xefE818139614Ae081e122D78bb414e54d7248cFa",
      "0x83c5c3999602b2d2A1110b3b64F935796Ea86df9",
      "0xcd90B9073d0C70F9FD374Ec157a02322417A056b",
      "0x17475263933262a13f73913E7BF576a4D074eCd9",
      "0x0C972E498C18233cB849d1E0bDaAEd7ef0f5EC00",
      "0x452ABAaBE704B2c25f4350676731c3151e8E514f",
      "0xEfA918B975397A502184feA1D428b3a445B33968",
      "0xb11a6e53B2Aa2d18a7C11B1d3e3760240A7B2bd5",
      "0xBf6A42Fe9FbE77bA09730176eACBE496d7421b06",
      "0xec86B48CA08D634187831b8ef94E0d48B8A06eD6",
      "0x2459a0dB258977DE1E73b1913b7F36956CacE14F",
      "0x07Aa89574e749a1C0E29ef61C1DA8141D6f15093",
      "0x9c47C97e25f011828f46e725BcCeaA7a5066A610",
      "0x4B5C5b5B4CAaCCaA58223fC7D5A91C3B41D9AeC6",
      "0x8B9566C2b4629d75D5407a442e687ba476c6008F",
      "0x1d5Cfe0258A838fb330E55070e34C809c16d544F",
    ];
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
      // First, update the list of popular tokens based on recent database queries
      logger.info("Updating popular tokens list");
      await this.updatePopularTokensList();
      logger.info(
        `Popular tokens list updated, tracking ${this.popularTokenAddresses.length} tokens`
      );

      // Then update cache for all popular tokens
      for (const tokenAddress of this.popularTokenAddresses) {
        try {
          logger.info(`Updating cache for token: ${tokenAddress}`);

          // Force update the token's price data in cache
          await this.forceUpdateToken(tokenAddress);
          logger.info(`Successfully updated cache for token: ${tokenAddress}`);

          // Small delay to avoid overwhelming the blockchain node
          await new Promise((resolve) => setTimeout(resolve, 2000));
        } catch (error) {
          logger.error(
            `Error updating cache for token ${tokenAddress}:`,
            error instanceof Error ? error.message : String(error)
          );
          // Continue with next token
        }
      }

      // Run cache cleanup after updates
      await this.cleanupCache();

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

  /**
   * Clean up old cache entries
   */
  private async cleanupCache(): Promise<void> {
    try {
      logger.info("Running cache cleanup job");

      // Get date threshold for cleanup
      const cleanupThreshold = new Date();
      cleanupThreshold.setDate(
        cleanupThreshold.getDate() - this.CACHE_CLEANUP_DAYS
      );

      logger.info(`Cleanup threshold date: ${cleanupThreshold.toISOString()}`);

      // Find recently accessed tokens to keep
      const recentlyAccessed = await PriceHistory.aggregate([
        { $match: { updatedAt: { $gte: cleanupThreshold } } },
        { $group: { _id: "$tokenAddress" } },
      ]);

      logger.info(
        `Found ${recentlyAccessed.length} recently accessed tokens to keep`
      );

      const tokensToKeep = new Set([
        ...this.popularTokenAddresses,
        ...recentlyAccessed.map((token) => token._id),
      ]);

      logger.info(`Total tokens to keep in cache: ${tokensToKeep.size}`);

      // Find and delete old cache entries for tokens not in the keep list
      const deleteResult = await PriceHistory.deleteMany({
        tokenAddress: { $nin: Array.from(tokensToKeep) },
        updatedAt: { $lt: cleanupThreshold },
      });

      logger.info(
        `Cache cleanup completed: ${deleteResult.deletedCount} old entries removed`
      );
    } catch (error) {
      logger.error(
        "Error in cache cleanup job:",
        error instanceof Error
          ? { message: error.message, stack: error.stack }
          : String(error)
      );
    }
  }

  /**
   * Update the list of popular tokens based on database queries
   */
  private async updatePopularTokensList(): Promise<void> {
    try {
      // Find tokens that have been accessed in the last 24 hours
      const oneDayAgo = new Date();
      oneDayAgo.setDate(oneDayAgo.getDate() - 1);

      logger.info(
        `Finding popular tokens accessed since: ${oneDayAgo.toISOString()}`
      );

      // Get the most frequently accessed tokens
      const popularTokens = await PriceHistory.aggregate([
        { $match: { updatedAt: { $gte: oneDayAgo } } },
        { $group: { _id: "$tokenAddress", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 }, // Limit to top 10 tokens
      ]);

      logger.info(`Found ${popularTokens.length} frequently accessed tokens`);

      // Extract token addresses
      const newPopularTokens = popularTokens.map((token) => token._id);

      // Merge with default popular tokens (keeping defaults if no popular ones found)
      if (newPopularTokens.length > 0) {
        // Create a set of all token addresses
        const combinedTokens = new Set([
          ...this.popularTokenAddresses,
          ...newPopularTokens,
        ]);

        // Convert back to array
        this.popularTokenAddresses = Array.from(combinedTokens);

        logger.info(
          `Updated popular tokens list, now tracking ${this.popularTokenAddresses.length} tokens`
        );
      } else {
        logger.info("No new popular tokens found, keeping default list");
      }
    } catch (error) {
      logger.error(
        "Error updating popular tokens list:",
        error instanceof Error
          ? { message: error.message, stack: error.stack }
          : String(error)
      );

      // Don't throw - we'll continue with existing popular tokens
      logger.info("Continuing with existing popular tokens list");
    }
  }

  /**
   * Force update a specific token's cache
   */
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
