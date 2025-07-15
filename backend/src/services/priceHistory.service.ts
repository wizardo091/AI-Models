import { ethers } from "ethers";
import uniswapFactory from "@uniswap/v2-periphery/build/IUniswapV2Factory.json";
import tokenService from "./tokenService";
import logger from "../config/logger";
import PriceHistory from "../models/PriceHistory";
import TokenAge from "../models/TokenAge";
import { Bar, UdfHistoryResponse } from "../types/tradingview";
import { ContractTokenInfo } from "../types/token";
import BONDING_ABI from "../abi/Bonding.json";
import { getBlockNumber, fetchLogs, EtherscanLog } from "../utils/etherscan";
import {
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
  ): Promise<{ event: EtherscanLog; timestamp: number }[]> {
    try {
      // Convert timestamps to block numbers
      const fromBlockNumber = await getBlockNumber(fromTimestamp);
      const toBlockNumber = await getBlockNumber(toTimestamp);

      // Get the "graduation" block after which Uniswap becomes the source of truth
      const graduatedBlockNumber = await tokenService.getGraduatedEventForToken(
        contractTokenInfo
      );

      let swapEvents: EtherscanLog[] = [];
      let updatedReservesEvents: EtherscanLog[] = [];
      let uniswapSwapEvents: EtherscanLog[] = [];
      let uniswapSyncEvents: EtherscanLog[] = [];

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

      // Attach timestamps using the timeStamp field from EtherscanLog
      const attachTimestamps = (events: EtherscanLog[]) =>
        events.map((event) => ({
          event,
          timestamp: Number(event.timeStamp),
        }));

      // Combine all events and sort by timestamp
      const allEvents = [
        ...attachTimestamps(swapEvents),
        ...attachTimestamps(updatedReservesEvents),
        ...attachTimestamps(uniswapSwapEvents),
        ...attachTimestamps(uniswapSyncEvents),
      ];

      return allEvents.sort((a, b) => a.timestamp - b.timestamp);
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
      logger.info(`Clampped fromTimeStamp: ${fromTimestamp}`);
      logger.info(`Clampped toTimeStamp: ${toTimestamp}`);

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
      });

      if (!doc?.historyData) {
        return null;
      }

      const {
        t = [],
        o = [],
        h = [],
        l = [],
        c = [],
        v = [],
      } = doc.historyData;
      // Find indices where t is in range
      const indices = t
        .map((timestamp: number, idx: number) =>
          timestamp >= fromTimestamp && timestamp <= toTimestamp ? idx : -1
        )
        .filter((idx: number) => idx !== -1);
      // Filter all arrays by these indices
      const filterByIndices = (arr: any[]) =>
        indices.map((idx: number) => arr[idx]);

      return {
        s: "ok",
        t: filterByIndices(t),
        o: filterByIndices(o),
        h: filterByIndices(h),
        l: filterByIndices(l),
        c: filterByIndices(c),
        v: filterByIndices(v),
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
