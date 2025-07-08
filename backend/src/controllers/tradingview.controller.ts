import { Request, Response } from "express";
import priceHistoryService from "../services/priceHistory.service";
import logger from "../config/logger";
import { SymbolInfo, UdfConfiguration } from "../types/tradingview";
import {
  UpdateHistory,
  getResolutionInSeconds,
  clampTimestampToResolution,
} from "../utils/HistoryUpdate";
import { RESOLUTIONS } from "../utils/HistoryUpdate";
import { UdfHistoryResponse } from "../types/tradingview";
import PriceHistory from "../models/PriceHistory";
import TokenAge from "../models/TokenAge";

class TradingViewController {
  constructor() {
    // Bind methods to ensure 'this' context is preserved when used as callbacks
    this.getSymbolInfo = this.getSymbolInfo.bind(this);
    this.getHistory = this.getHistory.bind(this);
    this.search = this.search.bind(this);
    this.getConfig = this.getConfig.bind(this);
    this.getHealth = this.getHealth.bind(this);
    this.updateCache = this.updateCache.bind(this);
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
      supported_resolutions: RESOLUTIONS,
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
      supported_resolutions: RESOLUTIONS,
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
      let fromTimestamp = parseInt(from as string);
      let toTimestamp = parseInt(to as string);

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
        "down"
      );

      try {
        // Try to get from cache
        const cachedData = await this.getHistoryFromCache(
          tokenAddress as string,
          fromTimestamp,
          toTimestamp,
          resolution as string
        );

        // Calculate expected bar count
        const barCount = Math.ceil(
          (toTimestamp - fromTimestamp) / resolutionInSeconds
        );

        if (cachedData && cachedData.t && cachedData.t.length >= barCount) {
          // Use cached data directly, but check for array consistency
          const { t, o, h, l, c, v } = cachedData;
          if (
            [t, o, h, l, c, v].some((arr) => !arr || arr.length !== t.length)
          ) {
            logger.error(
              `Cached data arrays are mismatched for ${tokenAddress} at ${resolution}`
            );
            return {
              s: "error",
              errmsg: "Cached data arrays are mismatched",
            };
          }
          return res.status(200).json(cachedData);
        }

        // Get price history from service
        logger.info("Processing the history", tokenAddress);
        const history = await priceHistoryService.getHistory(
          tokenAddress as string,
          fromTimestamp,
          toTimestamp,
          resolution as string
        );

        return res.status(200).json(history);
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
        return res.status(200).json({
          s: "error",
          errmsg: `Error retrieving data: ${error.message}`,
        });
      }
    } catch (error: any) {
      logger.error("Error in getHistory:", error);
      return res.status(200).json({
        s: "error",
        errmsg: `Error processing request: ${error.message}`,
      });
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

  // Admin endpoint to manually update price cache for specific token
  public async updateCache(req: Request, res: Response) {
    try {
      const { tokenAddress } = req.params;

      if (!tokenAddress) {
        return res.status(400).json({
          status: "error",
          message: "Token address is required",
        });
      }

      // Start the update in the background - don't await it
      const updatePromise = UpdateHistory(tokenAddress);

      // Respond immediately to the client
      res.status(202).json({
        status: "accepted",
        message: `Cache update for token ${tokenAddress} has been queued`,
        tokenAddress,
      });

      // Continue processing the update in the background
      updatePromise.catch((error) => {
        logger.error(
          `Background cache update failed for ${tokenAddress}:`,
          error
        );
      });
    } catch (error: any) {
      logger.error(`Error in updateCache for token:`, error);
      res.status(500).json({
        status: "error",
        message: `Failed to update cache: ${error.message}`,
      });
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

export default new TradingViewController();
