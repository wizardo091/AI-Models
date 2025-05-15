import Queue from "bull";
import { UpdateHistory } from "../utils/HistoryUpdate";
import logger from "../config/logger";

// Define MongoDB connection for Bull
const mongoConfig = {
  createClient: (type: any) => {
    switch (type) {
      case "client":
      case "subscriber":
        return require("ioredis").createClient(
          process.env.MONGODB_URI || "mongodb://localhost:27017/paca"
        );
      default:
        throw new Error(`Unexpected connection type: ${type}`);
    }
  },
};

// Create queues for each time resolution using MongoDB
const oneMinQueue = new Queue("1min-price-history", {
  createClient: () => require("ioredis-mock")(),
});
const fiveMinQueue = new Queue("5min-price-history", {
  createClient: () => require("ioredis-mock")(),
});
const fifteenMinQueue = new Queue("15min-price-history", {
  createClient: () => require("ioredis-mock")(),
});
const thirtyMinQueue = new Queue("30min-price-history", {
  createClient: () => require("ioredis-mock")(),
});
const oneHourQueue = new Queue("1hour-price-history", {
  createClient: () => require("ioredis-mock")(),
});
const fourHourQueue = new Queue("4hour-price-history", {
  createClient: () => require("ioredis-mock")(),
});
const oneDayQueue = new Queue("1day-price-history", {
  createClient: () => require("ioredis-mock")(),
});
const oneWeekQueue = new Queue("1week-price-history", {
  createClient: () => require("ioredis-mock")(),
});
const oneMonthQueue = new Queue("1month-price-history", {
  createClient: () => require("ioredis-mock")(),
});

// Process function for all queues
const processUpdateHistory = async (job: Queue.Job) => {
  const { tokenAddress, resolution } = job.data;
  logger.info(`Processing ${job.queue.name} update for token: ${tokenAddress}`);

  try {
    await UpdateHistory(tokenAddress, resolution);
    return { success: true };
  } catch (error) {
    logger.error(
      `Error processing ${job.queue.name} for token ${tokenAddress}:`,
      error instanceof Error ? error.message : String(error)
    );
    throw error;
  }
};

// Set up processors for each queue
oneMinQueue.process(processUpdateHistory);
fiveMinQueue.process(processUpdateHistory);
fifteenMinQueue.process(processUpdateHistory);
thirtyMinQueue.process(processUpdateHistory);
oneHourQueue.process(processUpdateHistory);
fourHourQueue.process(processUpdateHistory);
oneDayQueue.process(processUpdateHistory);
oneWeekQueue.process(processUpdateHistory);
oneMonthQueue.process(processUpdateHistory);

// Add token to all queues
export const addTokenToAllQueues = async (tokenAddress: string) => {
  try {
    logger.info(`Adding token ${tokenAddress} to all price history queues`);

    // Add jobs with repeat options based on the time ranges
    await oneMinQueue.add(
      { tokenAddress, resolution: "1" },
      {
        repeat: { cron: "* * * * *" }, // Every minute
      }
    );

    await fiveMinQueue.add(
      { tokenAddress, resolution: "5" },
      {
        repeat: { cron: "*/5 * * * *" }, // Every 5 minutes
      }
    );

    await fifteenMinQueue.add(
      { tokenAddress, resolution: "15" },
      {
        repeat: { cron: "*/15 * * * *" }, // Every 15 minutes
      }
    );

    await thirtyMinQueue.add(
      { tokenAddress, resolution: "30" },
      {
        repeat: { cron: "*/30 * * * *" }, // Every 30 minutes
      }
    );

    await oneHourQueue.add(
      { tokenAddress, resolution: "60" },
      {
        repeat: { cron: "0 * * * *" }, // Every hour
      }
    );

    await fourHourQueue.add(
      { tokenAddress, resolution: "240" },
      {
        repeat: { cron: "0 */4 * * *" }, // Every 4 hours
      }
    );

    await oneDayQueue.add(
      { tokenAddress, resolution: "D" },
      {
        repeat: { cron: "0 0 * * *" }, // Every day at midnight
      }
    );

    await oneWeekQueue.add(
      { tokenAddress, resolution: "W" },
      {
        repeat: { cron: "0 0 * * 1" }, // Every Monday at midnight
      }
    );

    await oneMonthQueue.add(
      { tokenAddress, resolution: "M" },
      {
        repeat: { cron: "0 0 1 * *" }, // First day of every month
      }
    );

    logger.info(
      `Successfully added token ${tokenAddress} to all price history queues`
    );
    return true;
  } catch (error) {
    logger.error(
      `Error adding token ${tokenAddress} to queues:`,
      error instanceof Error ? error.message : String(error)
    );
    throw error;
  }
};

// Remove token from all queues
export const removeTokenFromAllQueues = async (tokenAddress: string) => {
  try {
    logger.info(`Removing token ${tokenAddress} from all price history queues`);

    // Get all repeatable jobs from each queue
    const queues = [
      oneMinQueue,
      fiveMinQueue,
      fifteenMinQueue,
      thirtyMinQueue,
      oneHourQueue,
      fourHourQueue,
      oneDayQueue,
      oneWeekQueue,
      oneMonthQueue,
    ];

    for (const queue of queues) {
      const repeatableJobs = await queue.getRepeatableJobs();
      const tokenJobs = repeatableJobs.filter(
        (job) =>
          (job.id && job.id.includes(tokenAddress)) ||
          job.name.includes(tokenAddress)
      );

      for (const job of tokenJobs) {
        await queue.removeRepeatableByKey(job.key);
      }
    }

    logger.info(
      `Successfully removed token ${tokenAddress} from all price history queues`
    );
    return true;
  } catch (error) {
    logger.error(
      `Error removing token ${tokenAddress} from queues:`,
      error instanceof Error ? error.message : String(error)
    );
    throw error;
  }
};

// Error handlers
const handleError = (queue: Queue.Queue) => {
  queue.on("error", (error) => {
    logger.error(`Error in ${queue.name} queue:`, error);
  });

  queue.on("failed", (job, error) => {
    logger.error(
      `Job ${job.id || "unknown"} in ${queue.name} queue failed:`,
      error
    );
  });
};

// Set up error handlers for all queues
handleError(oneMinQueue);
handleError(fiveMinQueue);
handleError(fifteenMinQueue);
handleError(thirtyMinQueue);
handleError(oneHourQueue);
handleError(fourHourQueue);
handleError(oneDayQueue);
handleError(oneWeekQueue);
handleError(oneMonthQueue);

export {
  oneMinQueue,
  fiveMinQueue,
  fifteenMinQueue,
  thirtyMinQueue,
  oneHourQueue,
  fourHourQueue,
  oneDayQueue,
  oneWeekQueue,
  oneMonthQueue,
};
