import logger from "../config/logger";
import priceHistoryService from "../services/priceHistory.service";

export const RESOLUTIONS = [
  "1",
  "5",
  "15",
  "30",
  "60",
  "240",
  "1D",
  "1W",
  "1M",
];

export const UpdateHistory = async (
  tokenAddress: string,
  resolution?: string,
  fromOverride?: number,
  toOverride?: number
): Promise<void> => {
  try {
    logger.info(
      `Starting force update for token: ${tokenAddress}${
        resolution ? `, resolution: ${resolution}` : ""
      }`
    );

    const now = Math.floor(Date.now() / 1000);

    // Define resolution-specific time ranges
    const timeRanges = {
      "1": { from: now - 20000, to: now }, // 1min: ~5.5 hours
      "5": { from: now - 100000, to: now }, // 5min: ~1.15 days
      "15": { from: now - 300000, to: now }, // 15min: ~3.5 days
      "30": { from: now - 600000, to: now }, // 30min: ~7 days
      "60": { from: now - 1200000, to: now }, // 1hour: ~14 days
      "240": { from: now - 4800000, to: now }, // 4hour: ~55 days
      "1D": { from: now - 365 * 24 * 60 * 60, to: now }, // 1day: 1 year
      "1W": { from: 1547078400, to: now }, // 1week: since Jan 2019
      "1M": { from: 880934400, to: now }, // 1month: since 1997
    };

    // We'll make a request for each common resolution to ensure all resolution caches are updated
    // If resolution is provided, only process that specific one
    const resolutions = resolution ? [resolution] : RESOLUTIONS;

    for (const res of resolutions) {
      try {
        logger.info(`Processing resolution ${res} for token ${tokenAddress}`);

        const timeRange = timeRanges[res as keyof typeof timeRanges];

        // Use override if provided
        let adjustedFrom = fromOverride ?? timeRange.from;
        const adjustedTo = toOverride ?? timeRange.to;

        // For longer timeframes, limit the data points to prevent memory issues
        if (!fromOverride) {
          if (res === "1D") {
            adjustedFrom = Math.max(adjustedFrom, now - 90 * 24 * 60 * 60);
          } else if (res === "1W") {
            adjustedFrom = Math.max(adjustedFrom, now - 52 * 7 * 24 * 60 * 60);
          } else if (res === "1M") {
            adjustedFrom = Math.max(adjustedFrom, now - 24 * 30 * 24 * 60 * 60);
          }
        }

        logger.info(
          `Time range for resolution ${res}: from=${adjustedFrom}, to=${adjustedTo}`
        );

        // Get the history data with resolution-specific time range
        logger.info(
          `Fetching price history data for token ${tokenAddress} at resolution ${res}`
        );

        const historyData = await priceHistoryService.getHistory(
          tokenAddress,
          adjustedFrom,
          adjustedTo,
          res
        );

        // Clear references to help garbage collection
        const dataPointCount = historyData?.t?.length || 0;

        // Add a small delay to avoid overwhelming the blockchain node
        await new Promise((resolve) => setTimeout(resolve, 1000));

        if (!historyData || dataPointCount === 0) {
          logger.warn(
            `No history data returned for ${tokenAddress} at resolution ${res}`
          );
          continue;
        }

        logger.info(
          `Retrieved ${dataPointCount} data points for ${tokenAddress} at resolution ${res}`
        );
      } catch (resError) {
        logger.error(
          `Error processing resolution ${res} for token ${tokenAddress}:`,
          resError instanceof Error ? resError.message : String(resError)
        );
        // Continue with next resolution
      }
    }

    logger.info(
      `Completed force update for ${
        resolution ? `resolution ${resolution}` : "all resolutions"
      } of token: ${tokenAddress}`
    );
  } catch (error) {
    logger.error(
      `Fatal error forcing update for token ${tokenAddress}:`,
      error instanceof Error
        ? { message: error.message, stack: error.stack }
        : String(error)
    );
    throw error;
  }
};

export function getResolutionInSeconds(resolution: string): number {
  switch (resolution.toUpperCase()) {
    case "1":
      return 60; // 1 minute
    case "5":
      return 5 * 60; // 5 minutes
    case "15":
      return 15 * 60; // 15 minutes
    case "30":
      return 30 * 60; // 30 minutes
    case "60":
      return 60 * 60; // 1 hour
    case "240":
      return 4 * 60 * 60; // 4 hours
    case "1D":
      return 24 * 60 * 60; // 1 day
    case "1W":
      return 7 * 24 * 60 * 60; // 1 week
    case "1M":
      return 30 * 24 * 60 * 60; // 1 month (approximate)
    default:
      logger.warn(`Unknown resolution: ${resolution}, defaulting to 1 day`);
      return 24 * 60 * 60; // Default to 1 day
  }
}

/**
 * Clamp a timestamp to the nearest resolution interval.
 * @param ts The timestamp to clamp (in seconds)
 * @param resolutionInSeconds The resolution interval in seconds
 * @param direction 'down' to floor, 'up' to ceil
 * @returns The clamped timestamp
 */
export function clampTimestampToResolution(
  ts: number,
  resolutionInSeconds: number,
  direction: "down" | "up"
): number {
  if (direction === "down") {
    return ts - (ts % resolutionInSeconds);
  } else {
    return ts % resolutionInSeconds === 0
      ? ts
      : ts + (resolutionInSeconds - (ts % resolutionInSeconds));
  }
}
