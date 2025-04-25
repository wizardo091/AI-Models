import cron from 'node-cron';
import logger from '../config/logger';
import priceHistoryService from '../services/priceHistory.service';
import PriceHistory from '../models/PriceHistory';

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
      // Examples - replace with your actual token addresses
      '0xYourPopularToken1Address',
      '0xYourPopularToken2Address',
      '0xYourPopularToken3Address',
    ];
  }

  /**
   * Start the background job
   */
  public start(): void {
    // Run update job every 5 minutes
    cron.schedule('*/1 * * * *', async () => {
      this.runJob();
    });
    
    // Run cleanup job once a day at midnight
    cron.schedule('0 0 * * *', async () => {
      this.cleanupCache();
    });
    
    logger.info('Price cache update job scheduled');
  }

  /**
   * Run the update job once
   */
  public async runJob(): Promise<void> {
    if (this.isRunning) {
      logger.info('Price cache update job already running, skipping');
      return;
    }

    this.isRunning = true;
    
    try {
      logger.info('Running price cache update job');
      
      // First, update the list of popular tokens based on recent database queries
      await this.updatePopularTokensList();
      
      // Then update cache for all popular tokens
      for (const tokenAddress of this.popularTokenAddresses) {
        try {
          logger.info(`Updating cache for token: ${tokenAddress}`);
          
          // Force update the token's price data in cache
          await this.forceUpdateToken(tokenAddress);
          
          // Small delay to avoid overwhelming the blockchain node
          await new Promise(resolve => setTimeout(resolve, 2000));
          
        } catch (error) {
          logger.error(`Error updating cache for token ${tokenAddress}:`, error);
          // Continue with next token
        }
      }
      
      logger.info('Price cache update job completed');
    } catch (error) {
      logger.error('Error in price cache update job:', error);
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Clean up old cache entries
   */
  private async cleanupCache(): Promise<void> {
    try {
      logger.info('Running cache cleanup job');
      
      // Get date threshold for cleanup
      const cleanupThreshold = new Date();
      cleanupThreshold.setDate(cleanupThreshold.getDate() - this.CACHE_CLEANUP_DAYS);
      
      // Find recently accessed tokens to keep
      const recentlyAccessed = await PriceHistory.aggregate([
        { $match: { updatedAt: { $gte: cleanupThreshold } } },
        { $group: { _id: '$tokenAddress' } }
      ]);
      
      const tokensToKeep = new Set([
        ...this.popularTokenAddresses,
        ...recentlyAccessed.map(token => token._id)
      ]);
      
      // Find and delete old cache entries for tokens not in the keep list
      const deleteResult = await PriceHistory.deleteMany({
        tokenAddress: { $nin: Array.from(tokensToKeep) },
        updatedAt: { $lt: cleanupThreshold }
      });
      
      logger.info(`Cache cleanup completed: ${deleteResult.deletedCount} old entries removed`);
    } catch (error) {
      logger.error('Error in cache cleanup job:', error);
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
      
      // Get the most frequently accessed tokens
      const popularTokens = await PriceHistory.aggregate([
        { $match: { updatedAt: { $gte: oneDayAgo } } },
        { $group: { _id: '$tokenAddress', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 } // Limit to top 10 tokens
      ]);
      
      // Extract token addresses
      const newPopularTokens = popularTokens.map(token => token._id);
      
      // Merge with default popular tokens (keeping defaults if no popular ones found)
      if (newPopularTokens.length > 0) {
        // Create a set of all token addresses
        const combinedTokens = new Set([
          ...this.popularTokenAddresses,
          ...newPopularTokens
        ]);
        
        // Convert back to array
        this.popularTokenAddresses = Array.from(combinedTokens);
        
        logger.info(`Updated popular tokens list, now tracking ${this.popularTokenAddresses.length} tokens`);
      }
    } catch (error) {
      logger.error('Error updating popular tokens list:', error);
    }
  }

  /**
   * Force update a specific token's cache
   */
  public async forceUpdateToken(tokenAddress: string): Promise<void> {
    try {
      // Call the appropriate method from the price history service to update the token
      // This assumes you have an internal method to update a token's data
      // You might need to modify your priceHistoryService to expose such functionality

      // In our implementation, we would utilize the private methods in priceHistoryService
      // But we're using a hacky way here to force an update
      // by making a getHistory call with a wide time range
      
      const now = Math.floor(Date.now() / 1000);
      const oneYearAgo = now - (365 * 24 * 60 * 60);
      
      // We'll make a request for each common resolution to ensure all resolution caches are updated
      const resolutions = ["1", "5", "15", "30", "60", "240", "D", "W", "M"];
      
      for (const resolution of resolutions) {
        await priceHistoryService.getHistory(
          tokenAddress,
          oneYearAgo,
          now,
          resolution
        );
      }
      
    } catch (error) {
      logger.error(`Error forcing update for token ${tokenAddress}:`, error);
      throw error;
    }
  }
}

// Export a singleton instance
const priceCacheUpdater = new PriceCacheUpdater();
export default priceCacheUpdater; 