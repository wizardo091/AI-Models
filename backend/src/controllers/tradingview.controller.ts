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
  public async getHealth(req: Request, res: Response) {
    try {
      res.json({
        status: "ok",
        timestamp: Math.floor(Date.now() / 1000),
        message: "UDF API is operational",
      });
    } catch (error: any) {
      logger.error("Error in getHealth:", error);
      res.status(500).json({ error: error.message });
    }
  }

  // UDF Config endpoint
  public async getConfig(req: Request, res: Response) {
    try {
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

      res.json(config);
    } catch (error: any) {
      logger.error("Error in getConfig:", error);
      res.status(500).json({ error: error.message });
    }
  }

  // UDF Symbol Info endpoint
  public async getSymbolInfo(req: Request, res: Response) {
    try {
      const { symbol } = req.query;
      if (!symbol) {
        return res.status(400).json({ error: "Missing required parameters" });
      }

      const symbolInfo: SymbolInfo = {
        name: req.query.symbol as string,
        ticker: req.query.symbol as string,
        symbol: req.query.symbol as string,
        full_name: `BASE:${req.query.symbol}`,
        description: `${req.query.symbol}/PACA`,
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

      res.json(symbolInfo);
    } catch (error: any) {
      logger.error("Error in getSymbolInfo:", error);
      res.status(500).json({ error: error.message });
    }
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
  public async search(req: Request, res: Response) {
    try {
      const query = req.query.query as string;
      if (!query) {
        return res.status(400).json({ error: "Query is required" });
      }

      // Only return results if the query matches our token
      const results = query.toLowerCase().includes("paca")
        ? [
            {
              symbol: "PACA",
              full_name: "ALPACA:PACA",
              description: "Alpaca Network Token",
              exchange: "ALPACA",
              ticker: "PACA",
              type: "crypto",
            },
          ]
        : [];

      res.json(results);
    } catch (error: any) {
      logger.error("Error in search:", {
        error: {
          message: error.message,
          stack: error.stack,
        },
        context: { query: req.query.query },
      });
      res.status(500).json({ error: "Internal server error" });
    }
  }
}

export default new TradingViewController();
