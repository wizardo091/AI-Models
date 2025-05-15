import logger from "../config/logger";
import PriceHistory from "../models/PriceHistory";
import priceHistoryService from "../services/priceHistory.service";

export const UpdateHistory = async (
  tokenAddress: string,
  resolution?: string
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
      D: { from: now - 365 * 24 * 60 * 60, to: now }, // 1day: 1 year
      W: { from: 1547078400, to: now }, // 1week: since Jan 2019
      M: { from: 880934400, to: now }, // 1month: since 1997
    };

    // We'll make a request for each common resolution to ensure all resolution caches are updated
    // If resolution is provided, only process that specific one
    const resolutions = resolution
      ? [resolution]
      : ["1", "5", "15", "30", "60", "240", "D", "W", "M"];

    for (const res of resolutions) {
      try {
        logger.info(`Processing resolution ${res} for token ${tokenAddress}`);

        const timeRange = timeRanges[res as keyof typeof timeRanges];

        // Adjust time range for long periods to reduce data size
        let adjustedFrom = timeRange.from;
        const adjustedTo = timeRange.to;

        // For longer timeframes, limit the data points to prevent memory issues
        if (res === "D") {
          // For daily resolution, get last 90 days instead of whole year
          adjustedFrom = Math.max(adjustedFrom, now - 90 * 24 * 60 * 60);
        } else if (res === "W") {
          // For weekly resolution, get last 52 weeks instead of since 2019
          adjustedFrom = Math.max(adjustedFrom, now - 52 * 7 * 24 * 60 * 60);
        } else if (res === "M") {
          // For monthly resolution, get last 24 months instead of since 1997
          adjustedFrom = Math.max(adjustedFrom, now - 24 * 30 * 24 * 60 * 60);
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

        // Save the data to the database
        logger.info(
          `Saving to database: token=${tokenAddress}, resolution=${res}`
        );
        console.log("historyData", historyData?.s);
        try {
          // Update only necessary fields
          await PriceHistory.findOneAndUpdate(
            { tokenAddress, resolution: res },
            {
              $set: {
                tokenAddress,
                updatedAt: new Date(),
                historyData: historyData,
              },
            },
            { upsert: true } // Use 'false' for new to reduce memory usage
          );

          logger.info(
            `Successfully updated cache for ${tokenAddress} at resolution ${res}`
          );
        } catch (dbError) {
          logger.error(
            `Database error when saving ${tokenAddress} at resolution ${res}:`,
            dbError instanceof Error ? dbError.message : String(dbError)
          );
          // Continue with next resolution despite DB error
        }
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
