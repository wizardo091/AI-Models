import Queue from "bull";
import { UpdateHistory } from "../utils/HistoryUpdate";
import logger from "../config/logger";

export const priceHistoryUpdateQueue = new Queue("price-history-update", "redis://127.0.0.1:6379");

priceHistoryUpdateQueue.process(async (job) => {
  const { tokenAddress, resolutions, from, to } = job.data;
  logger.info(`Processing async price history update for ${tokenAddress}`);
  await UpdateHistory(tokenAddress, resolutions, from, to);
  logger.info(`Completed async price history update for ${tokenAddress}`);
}); 