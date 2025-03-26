import { Request, Response } from "express";
import tradingViewService from "../services/tradingview.service";
import logger from "../config/logger";
import { UdfConfiguration, SymbolInfo } from "../types/tradingview";

// Common resolutions supported by our service
const SUPPORTED_RESOLUTIONS = [
  "1",
  "5",
  "15",
  "30",
  "60",
  "240",
  "D",
  "W",
  "M",
];
const INTRADAY_MULTIPLIERS = ["1", "5", "15", "30", "60", "240"];

class TradingViewController {
  // UDF Config endpoint
  public async getConfig(req: Request, res: Response) {
    try {
      const config: UdfConfiguration = {
        supported_resolutions: SUPPORTED_RESOLUTIONS,
        supports_marks: false,
        supports_time: true,
        supports_timescale_marks: false,
        has_intraday: true,
        intraday_multipliers: INTRADAY_MULTIPLIERS,
        has_daily: true,
        has_weekly_and_monthly: true,
        exchanges: [
          {
            value: "ALPACA",
            name: "Alpaca Network",
            desc: "Alpaca Network DEX",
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
      logger.error("Error in getConfig:", {
        error: {
          message: error.message,
          stack: error.stack,
        },
      });
      res.status(500).json({ error: "Internal server error" });
    }
  }

  // UDF Symbol Info endpoint
  public async getSymbolInfo(req: Request, res: Response) {
    try {
      const tokenAddress = req.headers["x-token-address"] as string;
      if (!tokenAddress) {
        return res.status(400).json({ error: "Token address is required" });
      }

      tradingViewService.setTokenAddress(tokenAddress);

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
      // const tokenAddress = req.headers["x-token-address"] as string;
      // if (!tokenAddress) {
      //   return res.status(400).json({ error: "Token address is required" });
      // }

      // tradingViewService.setTokenAddress(tokenAddress);

      const { from, to, resolution, tokenAddress } = req.query;

      if (!from || !to || !resolution || !tokenAddress) {
        return res.status(400).json({ error: "Missing required parameters" });
      }

      tradingViewService.setTokenAddress(tokenAddress as string);

      try {
        const history = await tradingViewService.getHistory(
          parseInt(from as string),
          parseInt(to as string),
          resolution as string
        );

        res.json(history);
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
          },
        });
        res
          .status(500)
          .json({ error: error.message || "Internal server error" });
      }
    } catch (error: any) {
      logger.error("Error in getHistory:", {
        error: {
          message: error.message,
          stack: error.stack,
        },
        context: {
          from: req.query.from,
          to: req.query.to,
          resolution: req.query.resolution,
        },
      });
      res.status(500).json({ error: "Internal server error" });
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
