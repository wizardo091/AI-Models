import { providers, Contract, utils } from 'ethers';
import { Bar, UdfHistoryResponse } from '../types/tradingview';
import logger from '../config/logger';
import { Cache } from '../utils/cache';

class TradingViewService {
  private provider: providers.JsonRpcProvider;
  private cache: Cache<Bar[]>;
  private tokenAddress: string;

  constructor() {
    // Initialize provider with Base Sepolia
    this.provider = new providers.JsonRpcProvider(process.env.BASE_SEPOLIA_RPC_URL);
    this.cache = new Cache<Bar[]>(60 * 60 * 1000); // 1 hour cache
    this.tokenAddress = process.env.TOKEN_ADDRESS || '';
  }

  private async getSwapEvents(fromTimestamp: number, toTimestamp: number): Promise<Bar[]> {
    try {
      const cacheKey = `swaps_${fromTimestamp}_${toTimestamp}`;
      const cachedData = this.cache.get(cacheKey);
      if (cachedData) return cachedData;

      // Get swap events from contract
      const filter = {
        address: this.tokenAddress,
        topics: [
          utils.id("Swap(address,uint256,uint256,uint256,uint256,address)"),
        ],
        fromBlock: await this.getBlockNumberFromTimestamp(fromTimestamp),
        toBlock: await this.getBlockNumberFromTimestamp(toTimestamp)
      };

      const events = await this.provider.getLogs(filter);
      const bars = await this.processEventsIntoBars(events);

      this.cache.set(cacheKey, bars);
      return bars;
    } catch (error: any) {
      logger.error('Error fetching swap events:', {
        error: {
          message: error.message,
          stack: error.stack
        },
        context: {
          fromTimestamp,
          toTimestamp,
          tokenAddress: this.tokenAddress
        }
      });
      throw error;
    }
  }

  private async getBlockNumberFromTimestamp(timestamp: number): Promise<number> {
    try {
      // Binary search for block number
      let left = 0;
      let right = await this.provider.getBlockNumber();
      
      while (left <= right) {
        const mid = Math.floor((left + right) / 2);
        const block = await this.provider.getBlock(mid);
        if (!block) throw new Error('Block not found');
        
        if (block.timestamp === timestamp) return mid;
        if (block.timestamp < timestamp) left = mid + 1;
        else right = mid - 1;
      }
      
      return right;
    } catch (error: any) {
      logger.error('Error getting block number from timestamp:', {
        error: {
          message: error.message,
          stack: error.stack
        },
        context: { timestamp }
      });
      throw error;
    }
  }

  private async processEventsIntoBars(events: providers.Log[]): Promise<Bar[]> {
    try {
      const bars: Bar[] = [];
      let currentBar: Bar | null = null;

      for (const event of events) {
        const block = await this.provider.getBlock(event.blockNumber);
        if (!block) continue;

        const price = this.calculatePriceFromEvent(event);
        const timestamp = Math.floor(block.timestamp / 60) * 60; // Round to minute

        if (!currentBar || currentBar.time !== timestamp) {
          if (currentBar) bars.push(currentBar);
          currentBar = {
            time: timestamp,
            open: price,
            high: price,
            low: price,
            close: price,
            volume: 0
          };
        }

        if (currentBar) {
          currentBar.high = Math.max(currentBar.high, price);
          currentBar.low = Math.min(currentBar.low, price);
          currentBar.close = price;
          currentBar.volume += this.getVolumeFromEvent(event);
        }
      }

      if (currentBar) bars.push(currentBar);
      return bars;
    } catch (error: any) {
      logger.error('Error processing events into bars:', {
        error: {
          message: error.message,
          stack: error.stack
        }
      });
      throw error;
    }
  }

  private calculatePriceFromEvent(event: providers.Log): number {
    // Implement price calculation based on your swap event structure
    return 0; // Placeholder
  }

  private getVolumeFromEvent(event: providers.Log): number {
    // Implement volume calculation based on your swap event structure
    return 0; // Placeholder
  }

  public async getHistory(from: number, to: number, resolution: string): Promise<UdfHistoryResponse> {
    try {
      const bars = await this.getSwapEvents(from, to);
      
      if (bars.length === 0) {
        return { s: 'no_data' };
      }

      return {
        s: 'ok',
        t: bars.map(b => b.time),
        o: bars.map(b => b.open),
        h: bars.map(b => b.high),
        l: bars.map(b => b.low),
        c: bars.map(b => b.close),
        v: bars.map(b => b.volume)
      };
    } catch (error: any) {
      logger.error('Error getting history:', {
        error: {
          message: error.message,
          stack: error.stack
        },
        context: { from, to, resolution }
      });
      return {
        s: 'error',
        errmsg: 'Failed to fetch history data'
      };
    }
  }
}

export default new TradingViewService(); 