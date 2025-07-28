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

      // Convert bars to individual documents and upsert them
      const operations = bars.map((bar) => ({
        updateOne: {
          filter: {
            tokenAddress,
            resolution,
            timestamp: bar.time,
          },
          update: {
            $set: {
              tokenAddress,
              resolution,
              timestamp: bar.time,
              open: bar.open,
              high: bar.high,
              low: bar.low,
              close: bar.close,
              volume: bar.volume || 0,
              updatedAt: new Date(),
            },
          },
          upsert: true,
        },
      }));

      // Use bulkWrite for efficient batch operations
      await PriceHistory.bulkWrite(operations);

      logger.info(
        `Saved ${bars.length} bars for ${tokenAddress} at resolution ${resolution}`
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

      // If we have partial cache data, identify missing ranges and only generate those
      if (cachedData && cachedData.t && cachedData.t.length > 0) {
        logger.info(
          `Partial cache found for ${tokenAddress}: ${cachedData.t.length}/${barCount} bars. Generating missing bars.`
        );

        const missingRanges = this.findMissingRanges(
          cachedData.t,
          fromTimestamp,
          toTimestamp,
          resolutionInSeconds
        );

        let allBars: Bar[] = [];
        let allTimes: number[] = [];
        let allOpens: number[] = [];
        let allHighs: number[] = [];
        let allLows: number[] = [];
        let allCloses: number[] = [];
        let allVolumes: number[] = [];

        // Add existing cached data
        allTimes.push(...(cachedData.t || []));
        allOpens.push(...(cachedData.o || []));
        allHighs.push(...(cachedData.h || []));
        allLows.push(...(cachedData.l || []));
        allCloses.push(...(cachedData.c || []));
        allVolumes.push(...(cachedData.v || []));

        // Generate missing bars for each missing range
        for (const range of missingRanges) {
          logger.info(
            `Generating bars for missing range: ${range.from} to ${range.to}`
          );
          const missingBars = await this.generateVirtualTokenBars(
            tokenAddress,
            range.from,
            range.to,
            resolution
          );

          if (missingBars.length > 0) {
            await this.saveBarsToDatabase(
              tokenAddress,
              resolution,
              missingBars
            );
            allBars.push(...missingBars);
          }
        }

        // Merge and sort all data
        const allData = this.mergeAndSortData(cachedData, allBars);

        return allData;
      }

      // No cache data available, generate entire range
      logger.info(
        `No cache data found for ${tokenAddress}. Generating entire range.`
      );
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
      // Query individual bars within the timestamp range
      const bars = await PriceHistory.find({
        tokenAddress,
        resolution,
        timestamp: { $gte: fromTimestamp, $lte: toTimestamp },
      })
        .sort({ timestamp: 1 })
        .select("timestamp open high low close volume")
        .lean();

      if (!bars || bars.length === 0) {
        return null;
      }

      // Convert to TradingView format
      const t = bars.map((bar) => bar.timestamp);
      const o = bars.map((bar) => bar.open);
      const h = bars.map((bar) => bar.high);
      const l = bars.map((bar) => bar.low);
      const c = bars.map((bar) => bar.close);
      const v = bars.map((bar) => bar.volume);

      return {
        s: "ok",
        t,
        o,
        h,
        l,
        c,
        v,
      };
    } catch (error) {
      logger.error(
        `Error getting history from cache for ${tokenAddress}:`,
        error
      );

      return null;
    }
  }

  /**
   * Finds missing ranges in a timestamp array.
   * @param timestamps - Array of existing timestamps.
   * @param fromTimestamp - The start of the requested range.
   * @param toTimestamp - The end of the requested range.
   * @param resolutionInSeconds - The resolution in seconds.
   * @returns Array of missing ranges.
   */
  private findMissingRanges(
    timestamps: number[],
    fromTimestamp: number,
    toTimestamp: number,
    resolutionInSeconds: number
  ): { from: number; to: number }[] {
    const missingRanges: { from: number; to: number }[] = [];
    let currentFrom = fromTimestamp;

    for (let i = 0; i < timestamps.length; i++) {
      const currentTo = timestamps[i];

      if (currentFrom < currentTo) {
        missingRanges.push({ from: currentFrom, to: currentTo - 1 });
      }
      currentFrom = currentTo + resolutionInSeconds;
    }

    if (currentFrom < toTimestamp) {
      missingRanges.push({ from: currentFrom, to: toTimestamp });
    }

    return missingRanges;
  }

  /**
   * Merges cached data with newly generated data, ensuring correct ordering and no duplicates.
   * @param cachedData - Data from cache.
   * @param newBars - Data generated for missing ranges.
   * @returns Merged and sorted data.
   */
  private mergeAndSortData(
    cachedData: UdfHistoryResponse,
    newBars: Bar[]
  ): UdfHistoryResponse {
    const allTimes = [...(cachedData.t || [])];
    const allOpens = [...(cachedData.o || [])];
    const allHighs = [...(cachedData.h || [])];
    const allLows = [...(cachedData.l || [])];
    const allCloses = [...(cachedData.c || [])];
    const allVolumes = [...(cachedData.v || [])];

    for (const bar of newBars) {
      const index = allTimes.findIndex((t) => t === bar.time);
      if (index === -1) {
        allTimes.push(bar.time);
        allOpens.push(bar.open);
        allHighs.push(bar.high);
        allLows.push(bar.low);
        allCloses.push(bar.close);
        allVolumes.push(bar.volume || 0);
      } else {
        // If bar already exists, update it with the new data
        allOpens[index] = bar.open;
        allHighs[index] = bar.high;
        allLows[index] = bar.low;
        allCloses[index] = bar.close;
        allVolumes[index] = bar.volume || 0;
      }
    }

    // Sort by timestamp
    allTimes.sort((a, b) => a - b);

    // Ensure all arrays have the same length and are consistent
    const minLength = Math.min(
      allTimes.length,
      allOpens.length,
      allHighs.length,
      allLows.length,
      allCloses.length,
      allVolumes.length
    );

    return {
      s: "ok",
      t: allTimes.slice(0, minLength),
      o: allOpens.slice(0, minLength),
      h: allHighs.slice(0, minLength),
      l: allLows.slice(0, minLength),
      c: allCloses.slice(0, minLength),
      v: allVolumes.slice(0, minLength),
    };
  }
}

// Export a singleton instance
const priceHistoryService = new PriceHistoryService();
export default priceHistoryService;
