import { BigNumber, ethers } from "ethers";
import uniswapFactory from "@uniswap/v2-periphery/build/IUniswapV2Factory.json";
import tokenService from "./tokenService";
import logger from "../config/logger";
import PriceHistory from "../models/PriceHistory";
import TokenAge from "../models/TokenAge";
import { Bar, UdfHistoryResponse } from "../types/tradingview";
import { ContractTokenInfo } from "../types/token";
import BONDING_ABI from "../abi/Bonding.json";
import { monitorMemory } from "../utils/memoryMonitor";
import { getBlockNumber, fetchLogs } from "../utils/etherscan";
import {
  RESOLUTIONS,
  getResolutionInSeconds,
  clampTimestampToResolution,
} from "../utils/HistoryUpdate";

interface PriceHistoryPoint {
  price: number;
  timestamp: number;
}

interface SwapHistoryPoint {
  amountIn: number;
  amountOut: number;
  timestamp: number;
}

// Cache configuration
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const BACKGROUND_UPDATE_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes

// Performance/memory optimization parameters
const MAX_EVENTS_PER_BATCH = 500; // Process events in batches to avoid memory spikes
const CLEANUP_INTERVAL_MS = 60 * 1000; // 1 minute
const MAX_TIME_RANGE_DAYS = 365; // Limit time range to reduce memory usage

const topicForSwapEvent = ethers.utils.id(
  "Swap(uint256,uint256,uint256,uint256)"
);
const topicForUpdatedReservesEvent = ethers.utils.id(
  "UpdatedReserves(uint256,uint256)"
);

const topicForUniswapSwapEvent = ethers.utils.id(
  "Swap(address,uint256,uint256,uint256,uint256,address)"
);
const topicForUniswapSyncEvent = ethers.utils.id("Sync(uint112,uint112)");

class PriceHistoryService {
  private provider: ethers.providers.JsonRpcProvider | null = null;
  private bondingContract: ethers.Contract | null = null;
  private cachedTokens: Set<string> = new Set();
  private updatePromises: Map<string, Promise<void>> = new Map();
  private lastUpdated: Map<string, number> = new Map();
  private cleanupTimer: NodeJS.Timeout | null = null;

  constructor() {
    this.initializeProvider();
    this.startBackgroundUpdater();
    this.startCleanupTimer();
  }

  /**
   * Start a timer to periodically clean up resources
   */
  private startCleanupTimer(): void {
    this.cleanupTimer = setInterval(() => {
      try {
        // Log memory usage
        monitorMemory("PriceHistoryService cleanup");

        // Clear any stale promises
        const now = Date.now();
        for (const [tokenAddress, lastUpdate] of this.lastUpdated.entries()) {
          if (now - lastUpdate > CACHE_TTL_MS * 3) {
            // If a token hasn't been accessed in 3x the TTL, remove it from cache
            this.cachedTokens.delete(tokenAddress);
            this.lastUpdated.delete(tokenAddress);
            logger.info(`Removed stale token ${tokenAddress} from cache`);
          }
        }

        // Suggest garbage collection
        if (global.gc) {
          global.gc();
        }
      } catch (error) {
        logger.error("Error in cleanup timer:", error);
      }
    }, CLEANUP_INTERVAL_MS);
  }

  /**
   * Clean up resources on service shutdown
   */
  public cleanup(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }
    this.cachedTokens.clear();
    this.updatePromises.clear();
    this.lastUpdated.clear();
  }

  private initializeProvider(): void {
    try {
      this.provider = new ethers.providers.JsonRpcProvider(process.env.RPC_URL);

      // Initialize bonding contract if BONDING_CONTRACT_ADDRESS is set
      const bondingContractAddress = process.env.BONDING_CONTRACT_ADDRESS;
      if (bondingContractAddress && this.provider) {
        this.bondingContract = new ethers.Contract(
          bondingContractAddress,
          BONDING_ABI.abi,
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
   * Start background updater for cached tokens
   */
  private startBackgroundUpdater(): void {
    setInterval(async () => {
      try {
        // Log memory before update
        monitorMemory("PriceHistoryService background update start");

        // Process tokens in sequence to avoid memory spikes
        const tokenAddresses = Array.from(this.cachedTokens);
        for (const tokenAddress of tokenAddresses) {
          // Only update if not currently updating and enough time has passed
          const lastUpdate = this.lastUpdated.get(tokenAddress) || 0;
          if (
            !this.updatePromises.has(tokenAddress) &&
            Date.now() - lastUpdate > CACHE_TTL_MS
          ) {
            await this.updateTokenCache(tokenAddress);

            // Add a small delay between tokens to allow GC to work
            await new Promise((resolve) => setTimeout(resolve, 100));
          }
        }

        // Log memory after update
        monitorMemory("PriceHistoryService background update end");
      } catch (error) {
        logger.error("Error in background updater:", error);
      }
    }, BACKGROUND_UPDATE_INTERVAL_MS);
  }

  /**
   * Update cache for a specific token
   */
  private async updateTokenCache(tokenAddress: string): Promise<void> {
    // Skip if already updating
    if (this.updatePromises.has(tokenAddress)) {
      return;
    }

    // Create update promise
    const updatePromise = this.fetchAndStoreLatestData(tokenAddress);
    this.updatePromises.set(tokenAddress, updatePromise);

    try {
      await updatePromise;
      this.lastUpdated.set(tokenAddress, Date.now());
    } catch (error) {
      logger.error(`Error updating cache for ${tokenAddress}:`, error);
    } finally {
      this.updatePromises.delete(tokenAddress);

      // Suggest garbage collection after updating cache
      if (global.gc) {
        global.gc();
      }
    }
  }

  /**
   * Fetch the latest data and store in DB
   */
  private async fetchAndStoreLatestData(tokenAddress: string): Promise<void> {
    try {
      // Get current time
      const now = Math.floor(Date.now() / 1000);

      // Limit time range to reduce memory usage
      const oneYearAgo = now - 60 * 60 * 24 * MAX_TIME_RANGE_DAYS;
      const from = oneYearAgo;

      // Monitor memory at start
      monitorMemory(`fetchAndStoreLatestData for ${tokenAddress} - start`);

      // Get current token data
      const tokenInfo = await this.getVirtualTokenData(tokenAddress);
      if (!tokenInfo || !tokenInfo.data) {
        logger.warn(`No token info found for ${tokenAddress}`);
        return;
      }

      // Get historical events in chunks to avoid memory spikes
      logger.info(
        `Fetching historical events for ${tokenAddress} from ${from} to ${now}`
      );
      const allEvents = await this.fetchHistoricalEventsChunked(
        tokenInfo,
        from,
        now
      );

      if (allEvents.length === 0) {
        logger.warn(`No historical events found for ${tokenAddress}`);
        return;
      }

      // Process events to calculate prices
      logger.info(
        `Processing ${allEvents.length} events to calculate prices for ${tokenAddress}`
      );
      const priceHistory = await this.processEventsToPriceChunked(
        tokenAddress,
        allEvents
      );

      // Store price history for different resolutions
      for (const resolution of RESOLUTIONS) {
        const resolutionInSeconds = getResolutionInSeconds(resolution);
        const bars = this.generateBarsFromPriceHistory(
          priceHistory,
          from,
          now,
          resolutionInSeconds
        );
        // Save to database
        await this.saveBarsToDatabase(tokenAddress, resolution, bars);
        // Allow GC between resolution processing
        await new Promise((resolve) => setTimeout(resolve, 100));
      }

      // Add token to cached tokens set
      this.cachedTokens.add(tokenAddress);

      // Monitor memory at end
      monitorMemory(`fetchAndStoreLatestData for ${tokenAddress} - end`);
    } catch (error) {
      logger.error(
        `Error fetching and storing data for ${tokenAddress}:`,
        error
      );
      throw error;
    }
  }

  /**
   * Fetch historical events in chunks to avoid memory spikes
   */
  private async fetchHistoricalEventsChunked(
    contractTokenInfo: ContractTokenInfo,
    from: number,
    to: number
  ): Promise<{ event: ethers.Event; timestamp: number }[]> {
    try {
      // Calculate optimal chunk size based on time range
      const totalDays = (to - from) / (60 * 60 * 24);
      const chunkSizeDays = Math.min(
        30,
        Math.max(1, Math.ceil(totalDays / 12))
      );
      const chunkSizeSeconds = chunkSizeDays * 24 * 60 * 60;

      logger.info(
        `Fetching events in chunks of ${chunkSizeDays} days for ${contractTokenInfo.token}`
      );

      let allEvents: { event: ethers.Event; timestamp: number }[] = [];

      for (
        let chunkStart = from;
        chunkStart < to;
        chunkStart += chunkSizeSeconds
      ) {
        const chunkEnd = Math.min(to, chunkStart + chunkSizeSeconds);
        logger.info(
          `Fetching chunk from ${new Date(
            chunkStart * 1000
          ).toISOString()} to ${new Date(chunkEnd * 1000).toISOString()}`
        );

        const chunkEvents = await this.fetchHistoricalEvents(
          contractTokenInfo,
          chunkStart,
          chunkEnd
        );
        allEvents = allEvents.concat(chunkEvents);

        // Allow GC between chunks
        await new Promise((resolve) => setTimeout(resolve, 100));

        // Log memory after each chunk
        monitorMemory(
          `After fetching events chunk for ${contractTokenInfo.token}`
        );
      }

      // Sort all events by timestamp
      return allEvents.sort((a, b) => a.timestamp - b.timestamp);
    } catch (error) {
      logger.error(
        `Error fetching historical events in chunks for ${contractTokenInfo.token}:`,
        error
      );
      return [];
    }
  }

  /**
   * Process events to price history in chunks
   */
  private async processEventsToPriceChunked(
    tokenAddress: string,
    events: { event: ethers.Event; timestamp: number }[]
  ): Promise<PriceHistoryPoint[]> {
    try {
      if (events.length === 0) {
        return [];
      }

      const priceHistory: PriceHistoryPoint[] = [];

      // Find the mint event to get initial reserves
      const mintEvent = events.find((e) => e.event.event === "Mint");
      if (!mintEvent) {
        return priceHistory;
      }

      let [reserve0, reserve1] = mintEvent.event.args! as [
        BigNumber,
        BigNumber
      ];

      // Calculate initial price
      const initialReserve0Float = parseFloat(
        ethers.utils.formatEther(reserve0)
      );
      const initialReserve1Float = parseFloat(
        ethers.utils.formatEther(reserve1)
      );
      const initialPrice = initialReserve1Float / initialReserve0Float;

      // Add initial price point
      priceHistory.push({
        timestamp: mintEvent.timestamp,
        price: initialPrice,
      });

      // Process swaps in batches
      const swapEvents = events.filter((e) => e.event.event === "Swap");
      const batchSize = MAX_EVENTS_PER_BATCH;

      for (let i = 0; i < swapEvents.length; i += batchSize) {
        const batch = swapEvents.slice(i, i + batchSize);
        logger.info(
          `Processing batch ${i / batchSize + 1}/${Math.ceil(
            swapEvents.length / batchSize
          )} (${batch.length} events)`
        );

        // Apply all swaps in this batch
        for (const e of batch) {
          const [amount0In, amount0Out, amount1In, amount1Out] = e.event
            .args! as [BigNumber, BigNumber, BigNumber, BigNumber];

          // Update reserves
          reserve0 = reserve0.add(amount0In).sub(amount0Out);
          reserve1 = reserve1.add(amount1In).sub(amount1Out);

          // Calculate price
          const reserve0Float = parseFloat(ethers.utils.formatEther(reserve0));
          const reserve1Float = parseFloat(ethers.utils.formatEther(reserve1));
          const price = reserve1Float / reserve0Float;

          priceHistory.push({
            timestamp: e.timestamp,
            price,
          });
        }

        // Allow GC between batches
        await new Promise((resolve) => setTimeout(resolve, 50));
      }

      return priceHistory;
    } catch (error) {
      logger.error(`Error processing events for ${tokenAddress}:`, error);
      return [];
    }
  }

  /**
   * Save price bars to database
   */
  private async saveBarsToDatabase(
    tokenAddress: string,
    resolution: string,
    bars: Bar[]
  ): Promise<void> {
    try {
      if (bars.length === 0) {
        return;
      }

      // Convert bars to price points
      const pricePoints = bars.map((bar) => ({
        timestamp: bar.time,
        open: bar.open,
        high: bar.high,
        low: bar.low,
        close: bar.close,
        volume: bar.volume || 0,
      }));

      // Upsert price history document
      // Instead of replacing, merge new bars with existing data
      const existing = await PriceHistory.findOne({ tokenAddress, resolution });

      let mergedPricePoints = pricePoints;
      let mergedHistoryData = {
        s: "ok",
        t: bars.map((b) => b.time),
        o: bars.map((b) => b.open),
        h: bars.map((b) => b.high),
        l: bars.map((b) => b.low),
        c: bars.map((b) => b.close),
        v: bars.map((b) => b.volume || 0),
      };

      if (existing) {
        // Merge pricePoints by timestamp, always replacing with new data if timestamp matches
        const mergedPointsMap = new Map();
        // Add old points first
        (existing.pricePoints || []).forEach((pt: any) => {
          mergedPointsMap.set(pt.timestamp, pt);
        });
        // Add/replace with new points
        pricePoints.forEach((pt) => {
          mergedPointsMap.set(pt.timestamp, pt);
        });
        mergedPricePoints = Array.from(mergedPointsMap.values()).sort(
          (a, b) => a.timestamp - b.timestamp
        );

        // Merge historyData arrays by timestamp, always replacing with new data if timestamp matches
        const oldData = existing.historyData || {};
        const oldT = Array.isArray(oldData.t) ? oldData.t : [];
        const oldO = Array.isArray(oldData.o) ? oldData.o : [];
        const oldH = Array.isArray(oldData.h) ? oldData.h : [];
        const oldL = Array.isArray(oldData.l) ? oldData.l : [];
        const oldC = Array.isArray(oldData.c) ? oldData.c : [];
        const oldV = Array.isArray(oldData.v) ? oldData.v : [];

        // Build a map of timestamp to old bar values
        const oldBarMap = new Map<
          number,
          {
            open: number;
            high: number;
            low: number;
            close: number;
            volume: number;
          }
        >();
        oldT.forEach((t: number, idx: number) => {
          oldBarMap.set(t, {
            open: oldO[idx],
            high: oldH[idx],
            low: oldL[idx],
            close: oldC[idx],
            volume: oldV[idx],
          });
        });
        // Build a map of timestamp to new bar values
        const newBarMap = new Map<
          number,
          {
            open: number;
            high: number;
            low: number;
            close: number;
            volume: number;
          }
        >();
        bars.forEach((bar) => {
          newBarMap.set(bar.time, {
            open: bar.open,
            high: bar.high,
            low: bar.low,
            close: bar.close,
            volume: bar.volume || 0,
          });
        });
        // Merge all timestamps
        const allTimestampsSet = new Set<number>([
          ...oldBarMap.keys(),
          ...newBarMap.keys(),
        ]);
        const allTimestamps = Array.from(allTimestampsSet).sort(
          (a, b) => a - b
        );

        mergedHistoryData = {
          s: "ok",
          t: allTimestamps,
          o: allTimestamps.map((t) =>
            newBarMap.has(t) ? newBarMap.get(t)!.open : oldBarMap.get(t)!.open
          ),
          h: allTimestamps.map((t) =>
            newBarMap.has(t) ? newBarMap.get(t)!.high : oldBarMap.get(t)!.high
          ),
          l: allTimestamps.map((t) =>
            newBarMap.has(t) ? newBarMap.get(t)!.low : oldBarMap.get(t)!.low
          ),
          c: allTimestamps.map((t) =>
            newBarMap.has(t) ? newBarMap.get(t)!.close : oldBarMap.get(t)!.close
          ),
          v: allTimestamps.map((t) =>
            newBarMap.has(t)
              ? newBarMap.get(t)!.volume
              : oldBarMap.get(t)!.volume
          ),
        };
      }

      await PriceHistory.findOneAndUpdate(
        {
          tokenAddress,
          resolution,
        },
        {
          tokenAddress,
          resolution,
          pricePoints: mergedPricePoints,
          historyData: mergedHistoryData,
          updatedAt: new Date(),
        },
        { upsert: true }
      );

      logger.info(
        `Saved ${pricePoints.length} bars for ${tokenAddress} at resolution ${resolution}`
      );
    } catch (error) {
      logger.error(`Error saving bars to database for ${tokenAddress}:`, error);
      throw error;
    }
  }

  /**
   * Process events to price history
   */
  private async processEventsToPrice(
    tokenAddress: string,
    events: { event: ethers.Event; timestamp: number }[]
  ): Promise<PriceHistoryPoint[]> {
    try {
      const priceHistory: PriceHistoryPoint[] = [];
      let [reserve0, reserve1] = [BigNumber.from(0), BigNumber.from(0)];

      // Find the mint event to get initial reserves
      const mintEvent = events.find((e) => e.event.event === "Mint");
      if (!mintEvent) {
        return priceHistory;
      }

      [reserve0, reserve1] = mintEvent.event.args! as [BigNumber, BigNumber];

      // Calculate initial price
      const initialReserve0Float = parseFloat(
        ethers.utils.formatEther(reserve0)
      );
      const initialReserve1Float = parseFloat(
        ethers.utils.formatEther(reserve1)
      );
      const initialPrice = initialReserve1Float / initialReserve0Float;

      // Add initial price point
      priceHistory.push({
        timestamp: mintEvent.timestamp,
        price: initialPrice,
      });

      // Apply all swaps to calculate price points
      for (const e of events) {
        if (e.event.event !== "Swap") continue;

        const [amount0In, amount0Out, amount1In, amount1Out] = e.event
          .args! as [BigNumber, BigNumber, BigNumber, BigNumber];
        reserve0 = reserve0.add(amount0In).sub(amount0Out);
        reserve1 = reserve1.add(amount1In).sub(amount1Out);

        // Calculate price
        const reserve0Float = parseFloat(ethers.utils.formatEther(reserve0));
        const reserve1Float = parseFloat(ethers.utils.formatEther(reserve1));
        const price = reserve1Float / reserve0Float;

        priceHistory.push({
          timestamp: e.timestamp,
          price,
        });
      }

      return priceHistory;
    } catch (error) {
      logger.error(`Error processing events for ${tokenAddress}:`, error);
      return [];
    }
  }

  /**
   * Generate bars from price history
   */
  private generateBarsFromPriceHistory(
    priceHistory: PriceHistoryPoint[],
    from: number,
    to: number,
    resolutionInSeconds: number
  ): Bar[] {
    if (priceHistory.length === 0) {
      return [];
    }

    // Calculate bar count and create bars array
    const barCount = Math.ceil((to - from) / resolutionInSeconds);
    const bars: Bar[] = [];

    // Sort price history by timestamp
    priceHistory.sort((a, b) => a.timestamp - b.timestamp);

    // Initialize with the first price we know
    let lastPrice = priceHistory[0].price;

    for (let i = 0; i < barCount; i++) {
      const barStart = from + i * resolutionInSeconds;
      const barEnd = from + (i + 1) * resolutionInSeconds;

      // Filter price history within this bar's range
      const barPrices = priceHistory.filter(
        (p) => p.timestamp >= barStart && p.timestamp < barEnd
      );

      if (barPrices.length > 0) {
        // We have prices in this range
        const open = barPrices[0].price;
        const close = barPrices[barPrices.length - 1].price;

        // Calculate high and low
        let high = open;
        let low = open;

        for (const price of barPrices) {
          high = Math.max(high, price.price);
          low = Math.min(low, price.price);
        }

        bars.push({
          time: barStart,
          open,
          high,
          low,
          close,
        });

        lastPrice = close;
      } else {
        // No prices in this range, use the last known price
        bars.push({
          time: barStart,
          open: lastPrice,
          high: lastPrice,
          low: lastPrice,
          close: lastPrice,
        });
      }
    }

    return bars;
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
   * Fetch historical events for a token to reconstruct its price history.
   * This includes Swap and ReservesUpdated (pre-graduation) and Swap/Sync from Uniswap (post-graduation).
   * Also returns events just before the given time range if applicable.
   */
  public async fetchHistoricalEvents(
    contractTokenInfo: ContractTokenInfo,
    fromTimestamp: number,
    toTimestamp: number
  ): Promise<{ event: ethers.Event; timestamp: number }[]> {
    try {
      // Convert timestamps to block numbers
      const fromBlockNumber = await getBlockNumber(fromTimestamp);
      const toBlockNumber = await getBlockNumber(toTimestamp);

      // Get the "graduation" block after which Uniswap becomes the source of truth
      const graduatedBlockNumber = await tokenService.getGraduatedEventForToken(
        contractTokenInfo
      );

      let swapEvents: ethers.Event[] = [];
      let updatedReservesEvents: ethers.Event[] = [];
      let uniswapSwapEvents: ethers.Event[] = [];
      let uniswapSyncEvents: ethers.Event[] = [];

      if (toBlockNumber <= graduatedBlockNumber) {
        // Before graduation — fetch from legacy pair contract
        swapEvents = await fetchLogs({
          address: contractTokenInfo.pair,
          topic0: topicForSwapEvent,
          fromBlock: fromBlockNumber,
          toBlock: toBlockNumber,
        });
        updatedReservesEvents = await fetchLogs({
          address: contractTokenInfo.pair,
          topic0: topicForUpdatedReservesEvent,
          fromBlock: fromBlockNumber,
          toBlock: toBlockNumber,
        });
      } else {
        // After graduation — fetch from Uniswap pair
        const uniswapFactoryContract = new ethers.Contract(
          process.env.UNISWAP_FACTORY_ADDRESS!,
          uniswapFactory.abi,
          this.provider!
        );
        const uniswapPairAddress = await uniswapFactoryContract.getPair(
          contractTokenInfo.agentToken,
          process.env.PACA_CONTRACT_ADDRESS
        );

        if (fromBlockNumber <= graduatedBlockNumber) {
          // Split across graduation block: fetch both legacy and Uniswap data
          swapEvents = await fetchLogs({
            address: contractTokenInfo.pair,
            topic0: topicForSwapEvent,
            fromBlock: fromBlockNumber,
            toBlock: graduatedBlockNumber,
          });
          updatedReservesEvents = await fetchLogs({
            address: contractTokenInfo.pair,
            topic0: topicForUpdatedReservesEvent,
            fromBlock: fromBlockNumber,
            toBlock: graduatedBlockNumber,
          });

          uniswapSwapEvents = await fetchLogs({
            address: uniswapPairAddress,
            topic0: topicForUniswapSwapEvent,
            fromBlock: graduatedBlockNumber,
            toBlock: toBlockNumber,
          });
          uniswapSyncEvents = await fetchLogs({
            address: uniswapPairAddress,
            topic0: topicForUniswapSyncEvent,
            fromBlock: graduatedBlockNumber,
            toBlock: toBlockNumber,
          });
        } else {
          // Fully post-graduation — only Uniswap events
          uniswapSwapEvents = await fetchLogs({
            address: uniswapPairAddress,
            topic0: topicForUniswapSwapEvent,
            fromBlock: fromBlockNumber,
            toBlock: toBlockNumber,
          });
          uniswapSyncEvents = await fetchLogs({
            address: uniswapPairAddress,
            topic0: topicForUniswapSyncEvent,
            fromBlock: fromBlockNumber,
            toBlock: toBlockNumber,
          });
        }
      }

      // Helper function to attach timestamps to events by querying their block
      const withTimestamps = async (
        events: ethers.Event[]
      ): Promise<{ event: ethers.Event; timestamp: number }[]> => {
        return Promise.all(
          events.map(async (event) => {
            const block = await this.provider!.getBlock(event.blockNumber);
            return { event, timestamp: block.timestamp };
          })
        );
      };

      // Convert all events to include timestamps
      const allEvents = await Promise.all([
        withTimestamps(swapEvents),
        withTimestamps(updatedReservesEvents),
        withTimestamps(uniswapSwapEvents),
        withTimestamps(uniswapSyncEvents),
      ]);

      // Flatten and sort by timestamp
      return allEvents.flat().sort((a, b) => a.timestamp - b.timestamp);
    } catch (error) {
      logger.error(
        `Error fetching historical events for ${contractTokenInfo.token}:`,
        error
      );
      return [];
    }
  }

  /**
   * Get price history for UDF API with caching
   */
  public async getHistory(
    tokenAddress: string,
    fromTimestamp: number,
    toTimestamp: number,
    resolution: string
  ): Promise<UdfHistoryResponse> {
    logger.info(
      `Getting history for ${tokenAddress} from ${fromTimestamp} to ${toTimestamp} at resolution ${resolution}`
    );

    try {
      // Clamp toTimestamp to current time if in the future
      const nowSec = Math.floor(Date.now() / 1000);
      if (toTimestamp > nowSec) {
        logger.warn(
          `Requested 'to' timestamp (${toTimestamp}) is in the future. Clamping to current time (${nowSec}).`
        );
        toTimestamp = nowSec;
      }

      // Clamp fromTimestamp to token creation date if before creation
      try {
        const tokenAgeDoc = await TokenAge.findOne({
          tokenAddress: tokenAddress as string,
        });
        if (tokenAgeDoc && tokenAgeDoc.creationDate) {
          const creationTimestamp = Math.floor(
            new Date(tokenAgeDoc.creationDate).getTime() / 1000
          );
          if (fromTimestamp < creationTimestamp) {
            logger.warn(
              `Requested 'from' timestamp (${fromTimestamp}) is before token creation (${creationTimestamp}). Clamping to creation time.`
            );
            fromTimestamp = creationTimestamp;
          }
        }
      } catch (err) {
        logger.error(
          "Error checking token creation date in TokenAge model",
          err
        );
      }

      // Clamp fromTimestamp and toTimestamp to resolution interval
      const resolutionInSeconds = getResolutionInSeconds(resolution as string);
      fromTimestamp = clampTimestampToResolution(
        fromTimestamp,
        resolutionInSeconds,
        "down"
      );
      toTimestamp = clampTimestampToResolution(
        toTimestamp,
        resolutionInSeconds,
        "up"
      );

      // Try to get from cache
      const cachedData = await this.getHistoryFromCache(
        tokenAddress as string,
        fromTimestamp,
        toTimestamp,
        resolution as string
      );

      // Calculate expected bar count
      const barCount = (toTimestamp - fromTimestamp) / resolutionInSeconds;

      if (cachedData && cachedData.t && cachedData.t.length >= barCount) {
        // Use cached data directly, but check for array consistency
        const { t, o, h, l, c, v } = cachedData;
        if ([t, o, h, l, c, v].some((arr) => !arr || arr.length !== t.length)) {
          logger.error(
            `Cached data arrays are mismatched for ${tokenAddress} at ${resolution}`
          );
          return {
            s: "error",
            errmsg: "Cached data arrays are mismatched",
          };
        }
        return cachedData;
      }

      const bars = await this.generateVirtualTokenBars(
        tokenAddress,
        fromTimestamp,
        toTimestamp,
        resolution
      );
      if (bars.length > 0) {
        await this.saveBarsToDatabase(tokenAddress, resolution, bars);

        const times = bars.map((bar) => bar.time);
        const opens = bars.map((bar) => bar.open);
        const highs = bars.map((bar) => bar.high);
        const lows = bars.map((bar) => bar.low);
        const closes = bars.map((bar) => bar.close);
        const volumes = bars.map((bar) => bar.volume || 0);

        return {
          s: "ok",
          t: times,
          o: opens,
          h: highs,
          l: lows,
          c: closes,
          v: volumes,
        };
      }

      // Add default return for empty bars
      return {
        s: "no_data",
      };
    } catch (error) {
      logger.error(`Error getting history for ${tokenAddress}:`, error);
      return {
        s: "error",
        errmsg: `Failed to retrieve price history: ${error}`,
      };
    }
  }

  /**
   * Generate price bars for virtual tokens based on bonding curve data
   * This is the original implementation kept as fallback
   */
  private async generateVirtualTokenBars(
    tokenAddress: string,
    fromTimestamp: number,
    toTimestamp: number,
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
      const allEvents = await this.fetchHistoricalEvents(
        tokenInfo,
        fromTimestamp,
        toTimestamp
      );

      if (allEvents.length === 0) {
        logger.warn(
          `No Swap or UpdatedReserves events found for token ${tokenAddress} between timestamps ${fromTimestamp} (${new Date(
            fromTimestamp * 1000
          ).toISOString()}) and ${toTimestamp} (${new Date(
            toTimestamp * 1000
          ).toISOString()})`
        );
      }

      // Initialize price tracking variables
      let lastPrice = await tokenService.getTokenPrice(
        tokenInfo,
        fromTimestamp
      );
      const priceHistory: PriceHistoryPoint[] = [];
      const swapHistory: SwapHistoryPoint[] = [];

      for (const e of allEvents) {
        if (e.event.topics[0] === topicForUpdatedReservesEvent) {
          const [reserve0, reserve1] = ethers.utils.defaultAbiCoder.decode(
            ["uint256", "uint256"],
            e.event.data
          );
          const price = reserve1 / reserve0;
          priceHistory.push({
            timestamp: e.timestamp,
            price: price,
          });
        } else if (e.event.topics[0] === topicForSwapEvent) {
          const [amount0In, amount0Out, amount1In, amount1Out] =
            ethers.utils.defaultAbiCoder.decode(
              ["uint256", "uint256", "uint256", "uint256"],
              e.event.data
            );

          swapHistory.push({
            amountIn: parseInt(ethers.utils.formatEther(amount1In)),
            amountOut: parseInt(ethers.utils.formatEther(amount1Out)),
            timestamp: e.timestamp,
          });
        } else if (e.event.topics[0] === topicForUniswapSyncEvent) {
          const [reserve0, reserve1] = ethers.utils.defaultAbiCoder.decode(
            ["uint112", "uint112"],
            e.event.data
          );

          let price;
          if (
            process.env.PACA_CONTRACT_ADDRESS!.toLowerCase() <
            tokenInfo.agentToken.toLowerCase()
          ) {
            price = reserve0 / reserve1;
          } else {
            price = reserve1 / reserve0;
          }

          priceHistory.push({
            timestamp: e.timestamp,
            price: price,
          });
        } else if (e.event.topics[0] === topicForUniswapSwapEvent) {
          const [amount0In, amount1In, amount0Out, amount1Out] =
            ethers.utils.defaultAbiCoder.decode(
              ["uint256", "uint256", "uint256", "uint256"],
              e.event.data
            );

          if (
            process.env.PACA_CONTRACT_ADDRESS!.toLowerCase() <
            tokenInfo.agentToken.toLowerCase()
          ) {
            swapHistory.push({
              amountIn: parseInt(ethers.utils.formatEther(amount0In)),
              amountOut: parseInt(ethers.utils.formatEther(amount0Out)),
              timestamp: e.timestamp,
            });
          } else {
            swapHistory.push({
              amountIn: parseInt(ethers.utils.formatEther(amount1In)),
              amountOut: parseInt(ethers.utils.formatEther(amount1Out)),
              timestamp: e.timestamp,
            });
          }
        }
      }

      // console.log(`PriceHistory for ${tokenAddress}`, priceHistory);
      // console.log(`SwapHistory for ${tokenAddress}`, swapHistory);

      // Calculate resolution in seconds
      const resolutionInSeconds = getResolutionInSeconds(resolution);
      const barCount = (toTimestamp - fromTimestamp) / resolutionInSeconds;

      // Process each time interval to create bars
      const bars: Bar[] = [];

      for (let i = 0; i < barCount; i++) {
        const barRange = {
          start: fromTimestamp + i * resolutionInSeconds,
          end: fromTimestamp + (i + 1) * resolutionInSeconds,
        };

        // Filter Price History within a Bar range
        const intervalPriceHistory = priceHistory
          .filter(
            (a) => a.timestamp >= barRange.start && a.timestamp <= barRange.end
          )
          .sort((a, b) => a.timestamp - b.timestamp);

        // Filter Swap History within a Bar range
        const intervalSwapHistory = swapHistory
          .filter(
            (a) => a.timestamp >= barRange.start && a.timestamp <= barRange.end
          )
          .sort((a, b) => a.timestamp - b.timestamp);

        let open = lastPrice; // Default to last known price
        let high = lastPrice;
        let low = lastPrice;
        let close = lastPrice;
        let volume = 0;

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

        // Update volume
        for (const swapData of intervalSwapHistory) {
          volume += swapData.amountIn + swapData.amountOut;
        }

        // Create the bar
        bars.push({
          time: barRange.start,
          open: open,
          high: high,
          low: low,
          close: close,
          volume: volume,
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
   * Get history from cache
   */
  public async getHistoryFromCache(
    tokenAddress: string,
    fromTimestamp: number,
    toTimestamp: number,
    resolution: string
  ): Promise<UdfHistoryResponse | null> {
    try {
      const doc = await PriceHistory.findOne({
        tokenAddress,
        resolution,
        pricePoints: {
          $elemMatch: {
            timestamp: { $gte: fromTimestamp, $lte: toTimestamp },
          },
        },
      });

      if (!doc?.historyData) {
        return null;
      }

      return {
        s: "ok",
        t: doc.historyData.t || [],
        o: doc.historyData.o || [],
        h: doc.historyData.h || [],
        l: doc.historyData.l || [],
        c: doc.historyData.c || [],
        v: doc.historyData.v || [],
      };
    } catch (error) {
      logger.error(
        `Error getting history from cache for ${tokenAddress}:`,
        error
      );

      return null;
    }
  }
}

// Export a singleton instance
const priceHistoryService = new PriceHistoryService();
export default priceHistoryService;
