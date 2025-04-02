import { ethers } from "ethers";
import logger from "../config/logger";
import priceHistoryService from "../services/priceHistory.service";
import { BONDING_ABI } from "../abi";
import { calculatePrice } from "../abi/bonding";

/**
 * Job that periodically tracks prices of all virtual tokens
 * and stores them in the database for historical reference
 */
export async function trackVirtualTokenPrices() {
  try {
    logger.info("Starting virtual token price tracking job");
    
    // For now, just log that the job ran successfully
    logger.info("Job executed successfully, token tracking temporarily skipped for debugging");
    
    return;
    
    // Original job code commented out for debugging
    /*
    const bondingContractAddress = process.env.BONDING_CONTRACT_ADDRESS;
    
    if (!bondingContractAddress) {
      logger.error("BONDING_CONTRACT_ADDRESS environment variable not set");
      return;
    }

    const rpcUrl = process.env.BASE_MAINNET_RPC_URL || process.env.RPC_URL || "https://mainnet.base.org";
    const provider = new ethers.providers.JsonRpcProvider(rpcUrl);
    
    // Initialize bonding contract
    const bondingContract = new ethers.Contract(
      bondingContractAddress,
      BONDING_ABI,
      provider
    );

    // Get current timestamp
    const currentTimestamp = Math.floor(Date.now() / 1000);

    try {
      // Instead of trying to access tokenInfos directly, we'll scan the
      // most recently created tokens by their addresses
      // For testing purposes, we'll use a sample token address
      const sampleToken = "0x4CE83Bdf77578f43988bFd81953072AFd59e32e6";
      
      logger.info(`Testing with token ${sampleToken}`);
      
      const tokenInfo = await bondingContract.tokenInfo(sampleToken);
      
      // Skip tokens that are graduated to Uniswap
      if (tokenInfo && tokenInfo.tradingOnUniswap) {
        logger.info(`Token ${sampleToken} has graduated to Uniswap, skipping`);
        return;
      }
      
      // Calculate current price
      const currentPrice = calculatePrice(
        tokenInfo.data.supply,
        tokenInfo.data.liquidity
      );
      
      // Create a price point
      const pricePoint = {
        timestamp: currentTimestamp,
        open: currentPrice,
        high: currentPrice,
        low: currentPrice,
        close: currentPrice,
        volume: 0 // We don't track realtime volume in this job
      };
      
      // Get available resolutions
      const resolutions = ["1", "5", "15", "30", "60", "240", "D", "W", "M"];
      
      // Save price point for each resolution
      for (const resolution of resolutions) {
        await priceHistoryService.savePricePoints(
          sampleToken,
          resolution,
          [pricePoint]
        );
      }
      
      logger.info(`Tracked price for token ${sampleToken}: ${currentPrice}`);
    } catch (error) {
      logger.error(`Error tracking token:`, error);
    }
    */
  } catch (error) {
    logger.error("Error in trackVirtualTokenPrices job:", error);
  }
}

/**
 * Schedule the job to run every 5 minutes
 */
export function scheduleVirtualTokenPriceTracking() {
  // Run immediately
  trackVirtualTokenPrices();
  
  // Then schedule to run every 5 minutes
  setInterval(trackVirtualTokenPrices, 5 * 60 * 1000);
  
  logger.info("Virtual token price tracking scheduled");
} 