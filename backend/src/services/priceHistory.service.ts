import { BigNumber, ethers } from "ethers";
import axios from "axios";
import logger from "../config/logger";
import PriceHistory from "../models/PriceHistory";
import { Bar, UdfHistoryResponse } from "../types/tradingview";
import { BONDING_ABI, FPAIR_ABI } from "../abi";
import { ContractTokenInfo } from "../abi/bonding";

// Add timeout for axios requests
const axiosInstance = axios.create({
  timeout: 10000, // 10 second timeout
});

interface PriceHistory {
  price: number;
  timestamp: number;
}

class PriceHistoryService {
  private provider: ethers.providers.JsonRpcProvider | null = null;
  private bondingContract: ethers.Contract | null = null;

  constructor() {
    this.initializeProvider();
  }

  private initializeProvider(): void {
    try {
      this.provider = new ethers.providers.JsonRpcProvider(process.env.RPC_URL);

      // Initialize bonding contract if BONDING_CONTRACT_ADDRESS is set
      const bondingContractAddress = process.env.BONDING_CONTRACT_ADDRESS;
      if (bondingContractAddress && this.provider) {
        this.bondingContract = new ethers.Contract(
          bondingContractAddress,
          BONDING_ABI,
          this.provider
        );
        logger.info("Bonding contract initialized");
      } else {
        logger.warn(
          "Bonding contract not initialized: missing address or provider"
        );
      }
    } catch (error) {
      logger.error("Failed to initialize provider:", error);
    }
  }

  /**
   * Fetch virtual token data from the bonding contract
   */
  private async getVirtualTokenData(
    tokenAddress: string
  ): Promise<ContractTokenInfo | null> {
    try {
      const tokenInfo = await this.bondingContract!.tokenInfo(tokenAddress);
      return tokenInfo as ContractTokenInfo;
    } catch (error) {
      logger.error(
        `Error fetching virtual token data for ${tokenAddress}:`,
        error
      );
      return null;
    }
  }

  /**
   * Fetch historical events for the token to reconstruct price history
   * Also fetches the most recent event before the time range if it exists
   */
  private async fetchHistoricalEvents(
    tokenAddress: string,
    from: number,
    to: number
  ): Promise<{ event: ethers.Event; timestamp: number }[]> {
    try {
      if (!this.provider || !this.bondingContract) {
        throw new Error("Provider or bonding contract not initialized");
      }

      // First, check if this is a known virtual token
      const tokenInfo = await this.bondingContract.tokenInfo(tokenAddress);
      if (!tokenInfo || !tokenInfo.token) {
        logger.warn(`Token ${tokenAddress} not found in bonding contract`);
        return [];
      }

      const pairContract = new ethers.Contract(
        tokenInfo.pair,
        FPAIR_ABI,
        this.provider
      );

      const mintFilter = pairContract.filters.Mint();
      const swapFilter = pairContract.filters.Swap();

      // Get all historical events
      const events = await Promise.all([
        pairContract.queryFilter(mintFilter),
        pairContract.queryFilter(swapFilter),
      ]);

      // Flatten events
      const allEvents = events.flat();

      // For each event, get its block to determine timestamp
      const eventPromises = allEvents.map(async (event) => {
        const block = await this.provider!.getBlock(event.blockNumber);
        return {
          event,
          timestamp: block.timestamp,
        };
      });

      const timestampedEvents = await Promise.all(eventPromises);
      
      // Sort events by timestamp
      return timestampedEvents.sort((a, b) => a.timestamp - b.timestamp);
    } catch (error) {
      logger.error(
        `Error fetching historical events for ${tokenAddress}:`,
        error
      );
      return [];
    }
  }

  /**
   * Find the block number closest to a given timestamp
   */
  private async findBlockByTimestamp(timestamp: number): Promise<number> {
    const etherscanV2Url = "https://api.etherscan.io/v2/api";
    const apiKey = process.env.BASESCAN_API_KEY;

    if (!apiKey) {
      throw new Error(
        "BaseScan API key is missing, falling back to generated count"
      );
    }

    try {
      const response = await axiosInstance.get(etherscanV2Url, {
        params: {
          chainid: 8453, // Base Mainnet
          module: "block",
          action: "getblocknobytime",
          timestamp: timestamp,
          closest: "before",
          apikey: apiKey,
        },
      });

      let blockNumber = 0;
      if (response.data?.status === "1" && response.data?.result) {
        blockNumber = response.data.result;
      }
      return blockNumber;
    } catch (error) {
      logger.error(`Error finding block by timestamp ${timestamp}:`, error);
      throw error;
    }
  }

  /**
   * Get price history for UDF API
   */
  public async getHistory(
    tokenAddress: string,
    from: number,
    to: number,
    resolution: string
  ): Promise<UdfHistoryResponse> {
    logger.info(
      `Getting history for ${tokenAddress} from ${from} to ${to} at resolution ${resolution}`
    );

    try {
      // Generate bars for this token
      const bars = await this.generateVirtualTokenBars(
        tokenAddress,
        from,
        to,
        resolution
      );

      // Convert the bars to UDF response format
      const times = bars.map((bar) => bar.time);
      const opens = bars.map((bar) => bar.open);
      const highs = bars.map((bar) => bar.high);
      const lows = bars.map((bar) => bar.low);
      const closes = bars.map((bar) => bar.close);

      return {
        s: "ok",
        t: times,
        o: opens,
        h: highs,
        l: lows,
        c: closes,
      };
    } catch (error) {
      logger.error(`Error getting history for ${tokenAddress}`);
      throw error;
    }
  }

  /**
   * Generate price bars for virtual tokens based on bonding curve data
   */
  private async generateVirtualTokenBars(
    tokenAddress: string,
    from: number,
    to: number,
    resolution: string
  ): Promise<Bar[]> {
    try {
      // Get current token data
      const tokenInfo = await this.getVirtualTokenData(tokenAddress);
      if (!tokenInfo || !tokenInfo.data) {
        logger.warn(`No token info found for ${tokenAddress}`);
        return [];
      }

      // Get all historical events including those before the time range
      const allEvents = await this.fetchHistoricalEvents(tokenAddress, 0, to);

      if (allEvents.length === 0) {
        logger.warn(`No historical events found for ${tokenAddress}`);
        return [];
      }

      // Find the most recent event before the time range
      let lastEventBeforeRange = allEvents.filter(e => e.timestamp < from).pop();
      
      // Filter events within our time range
      const eventsInRange = allEvents.filter(
        e => e.timestamp >= from && e.timestamp <= to
      );

      // Initialize price tracking variables
      let lastPrice = 0;
      const priceHistory: PriceHistory[] = [];

      // If we have an event before the range, calculate its price
      if (lastEventBeforeRange) {
        if (lastEventBeforeRange.event.event === "Mint") {
          const [reserve0, reserve1] = lastEventBeforeRange.event.args! as [BigNumber, BigNumber];
          const reserve0Float = parseFloat(ethers.utils.formatEther(reserve0));
          const reserve1Float = parseFloat(ethers.utils.formatEther(reserve1));
          lastPrice = reserve1Float / reserve0Float;
        } else if (lastEventBeforeRange.event.event === "Swap") {
          // Find the mint event to get initial reserves
          const mintEvent = allEvents.find(e => e.event.event === "Mint")!;
          let [reserve0, reserve1] = mintEvent.event.args! as [BigNumber, BigNumber];

          // Apply all swaps up to our lastEventBeforeRange to get the correct price
          for (const e of allEvents) {
            if (e.timestamp > lastEventBeforeRange.timestamp) break;
            if (e.event.event !== "Swap") continue;

            const [amount0In, amount0Out, amount1In, amount1Out] = e.event.args! as [BigNumber, BigNumber, BigNumber, BigNumber];
            reserve0 = reserve0.add(amount0In).sub(amount0Out);
            reserve1 = reserve1.add(amount1In).sub(amount1Out);
          }
          
          const reserve0Float = parseFloat(ethers.utils.formatEther(reserve0));
          const reserve1Float = parseFloat(ethers.utils.formatEther(reserve1));
          lastPrice = reserve1Float / reserve0Float;
        }
      }

      // Process events in range
      if (eventsInRange.length > 0) {
        let [reserve0, reserve1] = [BigNumber.from(0), BigNumber.from(0)];
        
        // Find the mint event to get initial reserves
        const mintEvent = allEvents.find(e => e.event.event === "Mint")!;
        [reserve0, reserve1] = mintEvent.event.args! as [BigNumber, BigNumber];

        // Apply all swaps up to and including our range
        for (const e of allEvents) {
          if (e.timestamp > to) break;
          if (e.event.event !== "Swap") continue;

          const [amount0In, amount0Out, amount1In, amount1Out] = e.event.args! as [BigNumber, BigNumber, BigNumber, BigNumber];
          reserve0 = reserve0.add(amount0In).sub(amount0Out);
          reserve1 = reserve1.add(amount1In).sub(amount1Out);

          if (e.timestamp >= from) {
            // Calculate price using proper decimal handling
            const reserve0Float = parseFloat(ethers.utils.formatEther(reserve0));
            const reserve1Float = parseFloat(ethers.utils.formatEther(reserve1));
            const price = reserve1Float / reserve0Float;
            priceHistory.push({
              timestamp: e.timestamp,
              price
            });
            lastPrice = price;
          }
        }
      }

      // Calculate resolution in seconds
      const resolutionInSeconds = this.getResolutionInSeconds(resolution);
      const barCount = Math.ceil((to - from) / resolutionInSeconds);

      // Process each time interval to create bars
      const bars: Bar[] = [];

      for (let i = 0; i < barCount; i++) {
        const barRange = {
          start: from + i * resolutionInSeconds,
          end: from + (i + 1) * resolutionInSeconds,
        };

        // Filter Price History within a Bar range
        const intervalPriceHistory = priceHistory.filter(
          (a) => a.timestamp >= barRange.start && a.timestamp <= barRange.end
        );

        let open = lastPrice; // Default to last known price
        let high = lastPrice;
        let low = lastPrice;
        let close = lastPrice;

        // Process each event to calculate OHLCV
        if (intervalPriceHistory.length > 0) {
          open = intervalPriceHistory[0].price;
          high = open;
          low = open;
          close = intervalPriceHistory[intervalPriceHistory.length - 1].price;

          // Update high and low based on all prices in the interval
          for (const priceData of intervalPriceHistory) {
            high = Math.max(high, priceData.price);
            low = Math.min(low, priceData.price);
          }

          // Update last known price
          lastPrice = close;
        }

        // Create the bar
        bars.push({
          time: barRange.start,
          open,
          high,
          low,
          close,
        });
      }

      // Sort bars by timestamp
      bars.sort((a, b) => a.time - b.time);

      return bars;
    } catch (error) {
      logger.error(
        `Error generating virtual token bars for ${tokenAddress}:`,
        error
      );
      return [];
    }
  }

  /**
   * Convert resolution string to seconds
   */
  private getResolutionInSeconds(resolution: string): number {
    switch (resolution.toUpperCase()) {
      case "1":
      case "1M":
        return 60; // 1 minute
      case "5":
      case "5M":
        return 5 * 60; // 5 minutes
      case "15":
      case "15M":
        return 15 * 60; // 15 minutes
      case "30":
      case "30M":
        return 30 * 60; // 30 minutes
      case "60":
      case "1H":
      case "H":
        return 60 * 60; // 1 hour
      case "240":
      case "4H":
        return 4 * 60 * 60; // 4 hours
      case "D":
      case "1D":
        return 24 * 60 * 60; // 1 day
      case "W":
      case "1W":
        return 7 * 24 * 60 * 60; // 1 week
      case "M":
      case "1M":
        return 30 * 24 * 60 * 60; // 1 month (approximate)
      default:
        logger.warn(`Unknown resolution: ${resolution}, defaulting to 1 day`);
        return 24 * 60 * 60; // Default to 1 day
    }
  }
}

// Export a singleton instance
const priceHistoryService = new PriceHistoryService();
export default priceHistoryService;
