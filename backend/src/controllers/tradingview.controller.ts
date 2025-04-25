import { Request, Response } from "express";
import priceHistoryService from "../services/priceHistory.service";
import logger from "../config/logger";
import { SymbolInfo, UdfConfiguration } from "../types/tradingview";

class TradingViewController {
  constructor() {
    // Bind methods to ensure 'this' context is preserved when used as callbacks
    this.getSymbolInfo = this.getSymbolInfo.bind(this);
    this.getHistory = this.getHistory.bind(this);
    this.search = this.search.bind(this);
    this.getConfig = this.getConfig.bind(this);
    this.getHealth = this.getHealth.bind(this);
  }

  // UDF Health endpoint
  public async getHealth() {
    return {
      status: "ok",
      timestamp: Math.floor(Date.now() / 1000),
      message: "UDF API is operational",
    };
  }

  // UDF Config endpoint
  public async getConfig() {
    const config: UdfConfiguration = {
      supported_resolutions: ["1", "5", "15", "30", "60", "240", "D", "W", "M"],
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
          desc: "Base Network Exchange",
        },
      ],
      symbols_types: [
        {
          value: "crypto",
          name: "Cryptocurrency",
        },
      ],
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
      description: `PACA/${symbol}`,
      type: "crypto",
      session: "24x7",
      timezone: "Etc/UTC",
      exchange: "BASE",
      listed_exchange: "BASE",
      minmov: 1,
      pricescale: 1000000000000000000, // 18 decimals to match wei/ether conversion
      has_intraday: true,
      has_daily: true,
      has_weekly_and_monthly: true,
      supported_resolutions: ["1", "5", "15", "30", "60", "240", "D", "W", "M"],
      currency_code: symbol,
      original_currency_code: symbol,
      data_status: "streaming",
      has_empty_bars: true,
      has_no_volume: false,
      volume_precision: 4,
    };

    return symbolInfo;
  }

  // UDF History endpoint
  public async getHistory(req: Request, res: Response) {
    try {
      const { from, to, resolution, tokenAddress } = req.query;

      // Ensure we have all required parameters
      if (!from || !to || !resolution || !tokenAddress) {
        logger.warn("Missing required parameters for UDF history endpoint");
        return res
          .status(200)
          .json({ s: "error", errmsg: "Missing required parameters" });
      }

      const fromTimestamp = parseInt(from as string);
      const toTimestamp = parseInt(to as string);

      try {
        // Get price history from service
        logger.info(`Processing token ${tokenAddress}`);
        const history = await priceHistoryService.getHistory(
          tokenAddress as string,
          fromTimestamp,
          toTimestamp,
          resolution as string
        );

        return history;
      } catch (error: any) {
        logger.error("Error getting history:", {
          error: {
            message: error.message,
            stack: error.stack,
          },
          context: {
            from: req.query.from,
            to: req.query.to,
            resolution: req.query.resolution,
            tokenAddress: tokenAddress,
          },
        });
        throw error;
      }
    } catch (error: any) {
      logger.error("Error in getHistory:", error);
      throw error;
    }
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
          type: "crypto",
        },
        {
          symbol: "LLAMA",
          full_name: "BASE:LLAMA",
          description: "LLAMA/PACA",
          exchange: "BASE",
          type: "crypto",
        },
        {
          symbol: "PHI",
          full_name: "BASE:PHI",
          description: "PHI/PACA",
          exchange: "BASE",
          type: "crypto",
        },
      ];
    } catch (error: any) {
      logger.error("Error in search:", error);
      throw error;
    }
  }
}

export default new TradingViewController();
