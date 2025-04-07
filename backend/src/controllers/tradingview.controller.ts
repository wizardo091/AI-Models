import { Request, Response } from "express";
import tradingViewService from "../services/tradingview.service";
import priceHistoryService from "../services/priceHistory.service";
import logger from "../config/logger";
import { SymbolInfo, UdfConfiguration } from "../types/tradingview";
import { ethers } from "ethers";

class TradingViewController {
  constructor() {
    // Bind methods to ensure 'this' context is preserved when used as callbacks
    this.getSymbolInfo = this.getSymbolInfo.bind(this);
    this.getHistory = this.getHistory.bind(this);
    this.search = this.search.bind(this);
    this.isVirtualToken = this.isVirtualToken.bind(this);
    this.getConfig = this.getConfig.bind(this);
    this.getHealth = this.getHealth.bind(this);
  }

  // UDF Health endpoint
  public async getHealth() {
    return {
      status: "ok",
      timestamp: Math.floor(Date.now() / 1000),
      message: "UDF API is operational"
    };
  }

  // UDF Config endpoint
  public async getConfig() {
    const config: UdfConfiguration = {
      supported_resolutions: [
        "1",
        "5",
        "15",
        "30",
        "60",
        "240",
        "D",
        "W",
        "M",
      ],
      supports_marks: false,
      supports_time: true,
      supports_timescale_marks: false,
      has_intraday: true,
      has_daily: true,
      has_weekly_and_monthly: true,
      exchanges: [
        {
          value: "BASE",
          name: "BASE",
          desc: "Base Network Exchange"
        }
      ],
      symbols_types: [
        {
          value: "crypto",
          name: "Cryptocurrency"
        }
      ]
    };

    return config;
  }

  // UDF Symbol Info endpoint
  public async getSymbolInfo(symbol: string) {
    if (!symbol) {
      throw new Error("Missing required parameter: symbol");
    }

    const symbolInfo: SymbolInfo = {
      name: symbol,
      ticker: symbol,
      symbol: symbol,
      full_name: `BASE:${symbol}`,
      description: `${symbol}/PACA`,
      type: "crypto",
      session: "24x7",
      timezone: "Etc/UTC",
      exchange: "BASE",
      listed_exchange: "BASE",
      minmov: 1,
      pricescale: 1000000, // 6 decimals for better price display
      has_intraday: true,
      has_daily: true,
      has_weekly_and_monthly: true,
      supported_resolutions: [
        "1",
        "5",
        "15",
        "30",
        "60",
        "240",
        "D",
        "W",
        "M",
      ],
      currency_code: "PACA",
      original_currency_code: "PACA",
      data_status: "streaming",
      has_empty_bars: true,
      has_no_volume: false,
      volume_precision: 4,
    };

    return symbolInfo;
  }

  /**
   * Check if token is a virtual token
   * For simplicity, we're determining this by checking if the token's address is valid
   * and if it's a contract address on the Base network.
   */
  private async isVirtualToken(tokenAddress: string): Promise<boolean> {
    try {
      // First check if the address is valid
      if (!ethers.utils.isAddress(tokenAddress)) {
        logger.warn(`Invalid address format: ${tokenAddress}`);
        return false;
      }

      // For initial testing implementation, just return true to use our new service
      logger.info(`Token ${tokenAddress} considered as virtual for testing`);
      return true;
    } catch (error) {
      logger.error(`Error checking if ${tokenAddress} is a virtual token:`, error);
      return false;
    }
  }

  // UDF History endpoint
  public async getHistory(from: string, to: string, resolution: string, symbol: string = "MISTRAL") {
    // Ensure we have all required parameters
    if (!from || !to || !resolution) {
      throw new Error("Missing required parameters");
    }

    // Log the request with all parameters
    logger.info(`History request received:`, {
      from,
      to,
      resolution,
      symbol
    });

    const fromTimestamp = parseInt(from);
    const toTimestamp = parseInt(to);
    const resolutionStr = resolution;
    
    // Map known symbol names to token addresses
    const tokenSymbolMap: Record<string, string> = {
      "MISTRAL": "0xB46F42A146d696b61Cf5D25cE94D9b15eAc31d1e",
      "LLAMA": "0xF30e4A848D453B8Fdff63C4F99F0F8Dc332e6d68",
      "PHI": "0x31e81D7E7b9fc92Cf9036114dA87D0Eef74C2D17",
      "PACA": "0x98A27F70e867d77ad8647528Cb6dD3e17C465441"
    };

    // Default to MISTRAL if no symbol or unknown symbol provided
    const effectiveSymbol = symbol && tokenSymbolMap[symbol] ? symbol : "MISTRAL";
    
    try {
      // For now, return fallback data
      const result = this.generateFallbackHistory(fromTimestamp, toTimestamp, resolutionStr);
      
      // Log the response
      logger.info(`History response:`, {
        symbol: effectiveSymbol,
        status: result.s,
        dataPoints: result.s === "ok" && result.t ? result.t.length : 0
      });
      
      return result;
    } catch (error: any) {
      logger.error("Error in getHistory:", error);
      return { s: "error", errmsg: error.message };
    }
  }

  private generateFallbackHistory(from: number, to: number, resolution: string) {
    logger.info(`Generating fallback history data from ${from} to ${to} with resolution ${resolution}`);
    
    // Default fallback data
    const dayInSeconds = 24 * 60 * 60;
    const timeRange = to - from;
    const numPoints = Math.min(Math.ceil(timeRange / dayInSeconds), 50); // Max 50 days
    
    if (numPoints <= 0) {
      return { s: "no_data" };
    }
    
    const times = [];
    const opens = [];
    const highs = [];
    const lows = [];
    const closes = [];
    const volumes = [];
    
    // Base price around $1 with some randomness
    let price = 1.0 + 0.5 * Math.random();
    const timeStep = Math.floor(timeRange / numPoints);
    
    for (let i = 0; i < numPoints; i++) {
      const timestamp = from + i * timeStep;
      
      // Generate price movement (slightly trending upwards for demo)
      const changePercent = 0.02 * (Math.random() * 2 - 0.8); // -0.8% to +1.2% daily change
      price = Math.max(0.1, price * (1 + changePercent));
      
      const open = price;
      const close = price * (1 + 0.005 * (Math.random() * 2 - 1)); // ±0.5% from opening
      const high = Math.max(open, close) * (1 + 0.01 * Math.random()); // Up to 1% higher than max(open,close)
      const low = Math.min(open, close) * (1 - 0.01 * Math.random()); // Up to 1% lower than min(open,close)
      const volume = 10000 + Math.floor(Math.random() * 90000); // 10k-100k volume
      
      times.push(timestamp);
      opens.push(parseFloat(open.toFixed(6)));
      highs.push(parseFloat(high.toFixed(6)));
      lows.push(parseFloat(low.toFixed(6)));
      closes.push(parseFloat(close.toFixed(6)));
      volumes.push(volume);
    }
    
    return {
      s: "ok",
      t: times,
      o: opens,
      h: highs,
      l: lows,
      c: closes,
      v: volumes
    };
  }

  // UDF Search endpoint
  public async search(query: string) {
    if (!query) {
      throw new Error("Missing required parameter: query");
    }

    try {
      // For now, return a static list of symbols
      return [
        {
          symbol: "MISTRAL",
          full_name: "BASE:MISTRAL",
          description: "MISTRAL/PACA",
          exchange: "BASE",
          type: "crypto"
        },
        {
          symbol: "LLAMA",
          full_name: "BASE:LLAMA",
          description: "LLAMA/PACA",
          exchange: "BASE",
          type: "crypto"
        },
        {
          symbol: "PHI",
          full_name: "BASE:PHI",
          description: "PHI/PACA",
          exchange: "BASE",
          type: "crypto"
        }
      ];
    } catch (error: any) {
      logger.error("Error in search:", error);
      throw error;
    }
  }
}

export default new TradingViewController();
