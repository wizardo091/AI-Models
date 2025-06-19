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

// Set up processor for the 1min queue only
oneMinQueue.process(processUpdateHistory);

// Add token to the 1min queue only
export const addTokenToAllQueues = async (tokenAddress: string) => {
  try {
    logger.info(`Adding token ${tokenAddress} to 1min price history queue`);
    await oneMinQueue.add(
      { tokenAddress, resolution: "1" },
      {
        repeat: { cron: "* * * * *" }, // Every minute
      }
    );
    logger.info(
      `Successfully added token ${tokenAddress} to 1min price history queue`
    );
    return true;
  } catch (error) {
    logger.error(
      `Error adding token ${tokenAddress} to 1min queue:`,
      error instanceof Error ? error.message : String(error)
    );
    throw error;
  }
};

// Remove token from the 1min queue only
export const removeTokenFromAllQueues = async (tokenAddress: string) => {
  try {
    logger.info(`Removing token ${tokenAddress} from 1min price history queue`);
    const repeatableJobs = await oneMinQueue.getRepeatableJobs();
    const tokenJobs = repeatableJobs.filter(
      (job) =>
        (job.id && job.id.includes(tokenAddress)) ||
        job.name.includes(tokenAddress)
    );
    for (const job of tokenJobs) {
      await oneMinQueue.removeRepeatableByKey(job.key);
    }
    logger.info(
      `Successfully removed token ${tokenAddress} from 1min price history queue`
    );
    return true;
  } catch (error) {
    logger.error(
      `Error removing token ${tokenAddress} from 1min queue:`,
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

export {
  oneMinQueue,
};
