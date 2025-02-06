import { providers, Contract, utils } from 'ethers';
import { Bar, UdfHistoryResponse } from '../types/tradingview';
import logger from '../config/logger';
import { Cache } from '../utils/cache';

class TradingViewService {
  private provider: providers.JsonRpcProvider;
  private cache: Cache<providers.Log[]>;
  private tokenAddress: string;

  constructor() {
    // Initialize provider with Base Sepolia
    this.provider = new providers.JsonRpcProvider(process.env.BASE_SEPOLIA_RPC_URL);
    this.cache = new Cache<providers.Log[]>(60 * 60 * 1000); // 1 hour cache
    this.tokenAddress = process.env.TOKEN_ADDRESS || '';
  }

  private getResolutionInSeconds(resolution: string): number {
    const resolutionMap: { [key: string]: number } = {
      '1': 60,
      '5': 300,
      '15': 900,
      '30': 1800,
      '60': 3600,
      '240': 14400,
      'D': 86400,
      'W': 604800,
      'M': 2592000
    };
    
    // If resolution is not found in the map, try to parse it as minutes
    if (!resolutionMap[resolution]) {
      const minutes = parseInt(resolution);
      if (!isNaN(minutes)) {
        return minutes * 60;
      }
    }
    
    return resolutionMap[resolution] || 86400;
  }

  private async getBlocksInRange(fromTimestamp: number, toTimestamp: number): Promise<number[]> {
    try {
      const latestBlock = await this.provider.getBlockNumber();
      let blocks: number[] = [];
      
      // Binary search for start and end blocks
      const startBlock = await this.findNearestBlock(0, latestBlock, fromTimestamp);
      const endBlock = await this.findNearestBlock(startBlock, latestBlock, toTimestamp);
      
      // Get all block numbers in between
      for (let i = startBlock; i <= endBlock; i++) {
        blocks.push(i);
      }
      
      return blocks;
    } catch (error: any) {
      logger.error('Error getting blocks in range:', error);
      throw error;
    }
  }

  private async findNearestBlock(left: number, right: number, targetTimestamp: number): Promise<number> {
    while (left <= right) {
      const mid = Math.floor((left + right) / 2);
      const block = await this.provider.getBlock(mid);
      
      if (!block) {
        throw new Error(`Block ${mid} not found`);
      }

      if (block.timestamp === targetTimestamp) {
        return mid;
      }

      if (block.timestamp < targetTimestamp) {
        left = mid + 1;
      } else {
        right = mid - 1;
      }
    }
    
    return right;
  }

  private async getSwapEvents(fromTimestamp: number, toTimestamp: number): Promise<providers.Log[]> {
    try {
      const cacheKey = `swaps_${fromTimestamp}_${toTimestamp}`;
      const cachedData = this.cache.get(cacheKey);
      if (cachedData) return cachedData;

      const blocks = await this.getBlocksInRange(fromTimestamp, toTimestamp);
      
      // Split into smaller chunks to avoid RPC limits
      const chunkSize = 2000;
      const eventChunks = await Promise.all(
        Array(Math.ceil(blocks.length / chunkSize))
          .fill(0)
          .map(async (_, index) => {
            const start = index * chunkSize;
            const end = Math.min(start + chunkSize, blocks.length);
            const blockChunk = blocks.slice(start, end);

            return this.provider.getLogs({
              address: this.tokenAddress,
              topics: [utils.id("Swap(address,uint256,uint256,uint256,uint256,address)")],
              fromBlock: blockChunk[0],
              toBlock: blockChunk[blockChunk.length - 1]
            });
          })
      );

      const events = eventChunks.flat();
      
      if (events.length > 0) {
        this.cache.set(cacheKey, events);
      }
      
      return events;
    } catch (error: any) {
      logger.error('Error fetching swap events:', error);
      throw error;
    }
  }

  private async processEventsIntoBars(events: providers.Log[], resolution: string): Promise<Bar[]> {
    if (!events || events.length === 0) {
      logger.info('No events to process into bars');
      return [];
    }

    try {
      const resolutionSeconds = this.getResolutionInSeconds(resolution);
      const bars: { [timestamp: number]: Bar } = {};
      const blockPromises: Promise<providers.Block>[] = [];
      const blockCache = new Map<number, providers.Block>();

      // First, gather all unique block numbers
      const uniqueBlockNumbers = [...new Set(events.map(e => e.blockNumber))];
      
      // Fetch all blocks in parallel
      for (const blockNumber of uniqueBlockNumbers) {
        blockPromises.push(this.provider.getBlock(blockNumber));
      }
      
      // Wait for all block fetches to complete
      const blocks = await Promise.all(blockPromises);
      
      // Cache the blocks
      blocks.forEach((block, index) => {
        if (block) {
          blockCache.set(uniqueBlockNumbers[index], block);
        }
      });

      // Process events using cached blocks
      for (const event of events) {
        const block = blockCache.get(event.blockNumber);
        if (!block) continue;

        // Round timestamp to resolution interval
        const timestamp = Math.floor(block.timestamp / resolutionSeconds) * resolutionSeconds;
        const price = this.calculatePriceFromEvent(event);
        const volume = this.getVolumeFromEvent(event);

        if (!bars[timestamp]) {
          bars[timestamp] = {
            time: timestamp,
            open: price,
            high: price,
            low: price,
            close: price,
            volume: volume
          };
        } else {
          bars[timestamp].high = Math.max(bars[timestamp].high, price);
          bars[timestamp].low = Math.min(bars[timestamp].low, price);
          bars[timestamp].close = price;
          bars[timestamp].volume += volume;
        }
      }

      return Object.values(bars).sort((a, b) => a.time - b.time);
    } catch (error: any) {
      logger.error('Error processing events into bars:', error);
      throw error;
    }
  }

  private calculatePriceFromEvent(event: providers.Log): number {
    try {
      const iface = new utils.Interface([
        "event Swap(address sender, uint256 amount0In, uint256 amount1In, uint256 amount0Out, uint256 amount1Out, address to)"
      ]);
      const parsed = iface.parseLog(event);
      
      // Calculate price based on the actual swap amounts
      const amount0In = parsed.args.amount0In.toString();
      const amount1In = parsed.args.amount1In.toString();
      const amount0Out = parsed.args.amount0Out.toString();
      const amount1Out = parsed.args.amount1Out.toString();
      
      // Calculate price based on the actual amounts
      if (amount0In !== '0' && amount1Out !== '0') {
        return Number(amount1Out) / Number(amount0In);
      } else if (amount1In !== '0' && amount0Out !== '0') {
        return Number(amount1In) / Number(amount0Out);
      }
      
      return 0;
    } catch (error) {
      logger.error('Error calculating price from event:', error);
      return 0;
    }
  }

  private getVolumeFromEvent(event: providers.Log): number {
    try {
      const iface = new utils.Interface([
        "event Swap(address sender, uint256 amount0In, uint256 amount1In, uint256 amount0Out, uint256 amount1Out, address to)"
      ]);
      const parsed = iface.parseLog(event);
      
      // Sum of all amounts involved in the swap
      const amount0In = Number(parsed.args.amount0In.toString());
      const amount1In = Number(parsed.args.amount1In.toString());
      const amount0Out = Number(parsed.args.amount0Out.toString());
      const amount1Out = Number(parsed.args.amount1Out.toString());
      
      return amount0In + amount1In + amount0Out + amount1Out;
    } catch (error) {
      logger.error('Error getting volume from event:', error);
      return 0;
    }
  }

  public async getHistory(from: number, to: number, resolution: string): Promise<UdfHistoryResponse> {
    try {
      logger.info('Getting history:', { 
        from, 
        to, 
        resolution,
        fromDate: new Date(from * 1000).toISOString(),
        toDate: new Date(to * 1000).toISOString()
      });
      
      const events = await this.getSwapEvents(from, to);
      if (!events || events.length === 0) {
        logger.info('No events found for period');
        return { s: 'no_data' };
      }

      const bars = await this.processEventsIntoBars(events, resolution);
      if (!bars || bars.length === 0) {
        return { s: 'no_data' };
      }

      logger.info('Processed bars:', {
        barsCount: bars.length,
        firstBar: bars[0],
        lastBar: bars[bars.length - 1]
      });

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
      logger.error('Error getting history:', error);
      return {
        s: 'error',
        errmsg: 'Failed to fetch history data'
      };
    }
  }
}

export default new TradingViewService(); 