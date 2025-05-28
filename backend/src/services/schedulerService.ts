import logger from "../config/logger";
import PriceHistorySchedule from "../models/PriceHistorySchedule";
import { UpdateHistory } from "../utils/HistoryUpdate";

// Map resolution to interval in seconds
const RESOLUTION_INTERVALS: Record<string, number> = {
  "1": 60, // 1 minute
  "5": 5 * 60, // 5 minutes
  "15": 15 * 60, // 15 minutes
  "30": 30 * 60, // 30 minutes
  "60": 60 * 60, // 1 hour
  "240": 4 * 60 * 60, // 4 hours
  D: 24 * 60 * 60, // 1 day
  W: 7 * 24 * 60 * 60, // 1 week
  M: 30 * 24 * 60 * 60, // ~1 month (approximation)
};

class PriceHistorySchedulerService {
  private isRunning: boolean = false;
  private pollingInterval: NodeJS.Timeout | null = null;
  private isProcessing: boolean = false; // Flag to prevent overlapping executions

  /**
   * Start the scheduler service
   */
  public start(pollingIntervalMs: number = 60000): void {
    // Increased polling interval to 1 minute
    if (this.isRunning) {
      logger.warn("Scheduler service is already running");
      return;
    }

    logger.info(
      `Starting price history scheduler service with polling interval of ${pollingIntervalMs}ms`
    );

    this.isRunning = true;
    this.pollingInterval = setInterval(
      () => this.processScheduledJobs(),
      pollingIntervalMs
    );

    // Run immediately on start but with a small delay to allow server initialization
    setTimeout(() => this.processScheduledJobs(), 10000);
  }

  /**
   * Stop the scheduler service
   */
  public stop(): void {
    if (!this.isRunning) {
      logger.warn("Scheduler service is not running");
      return;
    }

    logger.info("Stopping price history scheduler service");

    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }

    this.isRunning = false;
  }

  /**
   * Process scheduled jobs that are due to run
   */
  private async processScheduledJobs(): Promise<void> {
    // Prevent overlapping executions which can cause memory issues
    if (this.isProcessing) {
      logger.warn(
        "Skipping job processing as previous run is still in progress"
      );
      return;
    }

    this.isProcessing = true;

    try {
      // Find just one job at a time to prevent memory issues
      const now = new Date();
      const dueJob = await PriceHistorySchedule.findOne({
        nextRunTime: { $lte: now },
        enabled: true,
      }).sort({ nextRunTime: 1 });

      if (!dueJob) {
        this.isProcessing = false;
        return;
      }

      logger.info(
        `Processing job for token ${dueJob.tokenAddress}, resolution ${dueJob.resolution}`
      );

      try {
        // Run the update with specific resolution to reduce memory consumption
        await UpdateHistory(dueJob.tokenAddress, dueJob.resolution);

        // Update job with new next run time and last run time
        const nextRunTime = new Date(now.getTime() + dueJob.interval * 1000);

        await PriceHistorySchedule.updateOne(
          { _id: dueJob._id },
          {
            $set: {
              nextRunTime,
              lastRunTime: now,
            },
          }
        );

        logger.info(
          `Job completed for ${dueJob.tokenAddress} at resolution ${dueJob.resolution}, next run at ${nextRunTime}`
        );
      } catch (jobError) {
        logger.error(
          `Error processing job for ${dueJob.tokenAddress} at resolution ${dueJob.resolution}:`,
          jobError instanceof Error ? jobError.message : String(jobError)
        );

        // Update next run time even on failure to prevent stuck jobs
        // Add a longer delay for failed jobs to prevent rapid retries
        const nextRunTime = new Date(
          now.getTime() + dueJob.interval * 2 * 1000
        );
        await PriceHistorySchedule.updateOne(
          { _id: dueJob._id },
          {
            $set: {
              nextRunTime,
              lastRunTime: now,
            },
          }
        );
      }

      // Force garbage collection if available (Node.js with --expose-gc flag)
      if (global.gc) {
        try {
          global.gc();
          logger.debug("Forced garbage collection completed");
        } catch (gcError) {
          logger.warn(
            "Failed to force garbage collection",
            gcError instanceof Error ? gcError.message : String(gcError)
          );
        }
      }
    } catch (error) {
      logger.error(
        "Error processing scheduled jobs:",
        error instanceof Error ? error.message : String(error)
      );
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Schedule a token for price history updates with better memory management
   */
  public async scheduleToken(
    tokenAddress: string,
    resolutions?: string[]
  ): Promise<void> {
    try {
      const resolutionsToSchedule =
        resolutions || Object.keys(RESOLUTION_INTERVALS);

      // Process smaller batches to avoid memory issues
      const batchSize = 3;
      const totalBatches = Math.ceil(resolutionsToSchedule.length / batchSize);

      logger.info(
        `Scheduling token ${tokenAddress} in ${totalBatches} batches`
      );

      const now = new Date();

      // Process in batches
      for (let batchIndex = 0; batchIndex < totalBatches; batchIndex++) {
        const start = batchIndex * batchSize;
        const end = Math.min(start + batchSize, resolutionsToSchedule.length);
        const batchResolutions = resolutionsToSchedule.slice(start, end);

        logger.info(
          `Processing batch ${
            batchIndex + 1
          }/${totalBatches} for token ${tokenAddress}`
        );

        const operations = [];

        for (const resolution of batchResolutions) {
          if (!RESOLUTION_INTERVALS[resolution]) {
            logger.warn(`Invalid resolution ${resolution}, skipping`);
            continue;
          }

          const interval = RESOLUTION_INTERVALS[resolution];
          // Spread initial runs more significantly to prevent clustering
          const staggerFactor = batchIndex * 0.2; // 20% additional stagger per batch
          const nextRunTime = new Date(
            now.getTime() + (Math.random() + staggerFactor) * interval * 1000
          );

          operations.push({
            updateOne: {
              filter: { tokenAddress, resolution },
              update: {
                $set: {
                  interval,
                  nextRunTime,
                  enabled: true,
                },
                $setOnInsert: {
                  tokenAddress,
                  resolution,
                  createdAt: now,
                },
              },
              upsert: true,
            },
          });
        }

        if (operations.length > 0) {
          await PriceHistorySchedule.bulkWrite(operations);
          logger.info(
            `Successfully scheduled batch ${
              batchIndex + 1
            } for token ${tokenAddress}`
          );
        }

        // Small delay between batches to prevent memory spikes
        if (batchIndex < totalBatches - 1) {
          await new Promise((resolve) => setTimeout(resolve, 500));
        }
      }

      logger.info(
        `Completed scheduling all resolutions for token ${tokenAddress}`
      );
    } catch (error) {
      logger.error(
        `Error scheduling token ${tokenAddress}:`,
        error instanceof Error ? error.message : String(error)
      );
      throw error;
    }
  }

  /**
   * Unschedule a token from price history updates
   */
  public async unscheduleToken(
    tokenAddress: string,
    resolutions?: string[]
  ): Promise<void> {
    try {
      if (resolutions && resolutions.length > 0) {
        // Disable specific resolutions
        await PriceHistorySchedule.updateMany(
          { tokenAddress, resolution: { $in: resolutions } },
          { $set: { enabled: false } }
        );
        logger.info(
          `Disabled ${resolutions.length} resolution schedules for token ${tokenAddress}`
        );
      } else {
        // Disable all resolutions for this token
        await PriceHistorySchedule.updateMany(
          { tokenAddress },
          { $set: { enabled: false } }
        );
        logger.info(
          `Disabled all resolution schedules for token ${tokenAddress}`
        );
      }
    } catch (error) {
      logger.error(
        `Error unscheduling token ${tokenAddress}:`,
        error instanceof Error ? error.message : String(error)
      );
      throw error;
    }
  }

  /**
   * Get scheduled jobs for a token with pagination to reduce memory usage
   */
  public async getScheduledJobs(
    tokenAddress: string,
    limit = 20,
    skip = 0
  ): Promise<any> {
    try {
      const total = await PriceHistorySchedule.countDocuments({ tokenAddress });
      const jobs = await PriceHistorySchedule.find({ tokenAddress })
        .sort({ resolution: 1 })
        .skip(skip)
        .limit(limit)
        .lean();

      return {
        total,
        jobs,
        page: Math.floor(skip / limit) + 1,
        pages: Math.ceil(total / limit),
      };
    } catch (error) {
      logger.error(
        `Error getting scheduled jobs for token ${tokenAddress}:`,
        error instanceof Error ? error.message : String(error)
      );
      throw error;
    }
  }

  public async updateTokenHistoryForRange(
    tokenAddress: string,
    resolutions?: string[],
    from?: number,
    to?: number
  ): Promise<void> {
    const resList = resolutions || ["1", "5", "15", "30", "60", "240", "D", "W", "M"];
    for (const res of resList) {
      await UpdateHistory(tokenAddress, res, from, to);
    }
  }
}

// Create singleton instance
const schedulerService = new PriceHistorySchedulerService();

export default schedulerService;
