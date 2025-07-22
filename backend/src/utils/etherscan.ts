import axios from "axios";
import logger from "../config/logger";

// Shared axios instance for Etherscan requests
export const axiosInstance = axios.create({
  timeout: 10000, // 10 second timeout
});
export const etherscanV2Url = "https://api.etherscan.io/v2/api";

// Define the EtherscanLog interface for logs returned by Etherscan
export interface EtherscanLog {
  address: string;
  topics: string[];
  data: string;
  blockNumber: string;
  blockHash: string;
  timeStamp: string;
  gasPrice: string;
  gasUsed: string;
  logIndex: string;
  transactionHash: string;
  transactionIndex: string;
}

/**
 * Fetch logs from Etherscan with flexible parameters.
 * @param options Object containing:
 *   - address: Contract address to fetch logs for
 *   - topic0: Main topic hash (event signature)
 *   - fromBlock: (optional) Start block
 *   - toBlock: (optional) End block
 *   - ...extraParams: Any additional params (e.g. topic1, topic2, etc)
 * @returns Array of log objects (raw from Etherscan)
 */
export const fetchLogs = async (options: {
  address: string;
  topic0: string;
  fromBlock?: number;
  toBlock?: number;
  [key: string]: any;
}): Promise<EtherscanLog[]> => {
  try {
    const apiKey = process.env.BASESCAN_API_KEY;
    if (!apiKey) {
      logger.warn("BaseScan API key is missing, cannot fetch logs");
      return [];
    }

    const offset = 1000; // Etherscan max per page
    let page = 1;
    let allLogs: EtherscanLog[] = [];
    let fromBlock = options.fromBlock;
    let toBlock = options.toBlock;
    let keepFetching = true;

    while (keepFetching) {
      // Build params for this page
      const params: Record<string, any> = {
        ...options,
        fromBlock,
        toBlock,
        chainid: 8453,
        module: "logs",
        action: "getLogs",
        apikey: apiKey,
        offset,
        page,
      };
      if (fromBlock === undefined) delete params.fromBlock;
      if (toBlock === undefined) delete params.toBlock;

      const response = await axiosInstance.get(etherscanV2Url, { params });
      const result = response.data?.result;
      // Handle Etherscan window size error
      if (
        response.data?.status === "0" &&
        typeof response.data?.message === "string" &&
        response.data.message.includes("Result window is too large")
      ) {
        // If we have logs, get the last block number and continue from there
        if (allLogs.length > 0) {
          // Find the highest block number in allLogs
          const lastLog = allLogs[allLogs.length - 1];
          const lastBlock = Number(lastLog.blockNumber);
          // Set new fromBlock to lastBlock + 1
          fromBlock = lastBlock + 1;
          page = 1;
          // Continue fetching
          continue;
        } else {
          // If no logs yet, reduce the offset or throw error
          logger.error(
            `Etherscan window too large and no logs fetched yet. Try narrowing block range.`
          );
          return allLogs;
        }
      }
      if (Array.isArray(result)) {
        allLogs = allLogs.concat(result);
        if (result.length < offset) {
          // last page for this window
          // If we hit the 10,000 window, continue from last block
          if (page * offset >= 10000 && result.length > 0) {
            const lastLog = result[result.length - 1];
            const lastBlock = Number(lastLog.blockNumber);
            fromBlock = lastBlock + 1;
            page = 1;
            // Continue fetching
            continue;
          } else {
            keepFetching = false;
            break;
          }
        } else {
          // Next page
          page++;
          // If next page would exceed 10,000 window, reset fromBlock
          if (page * offset > 10000 && result.length > 0) {
            const lastLog = result[result.length - 1];
            const lastBlock = Number(lastLog.blockNumber);
            fromBlock = lastBlock + 1;
            page = 1;
            // Continue fetching
            continue;
          }
        }
      } else {
        keepFetching = false;
        break; // error or no more data
      }
    }
    return allLogs;
  } catch (error) {
    logger.error(
      `Error fetching logs for ${options.address} topic ${options.topic0}:`,
      error
    );
    return [];
  }
};

/**
 * Retrieve the block number closest to the provided timestamp by finding the block mined just before the specified time
 */
export const getBlockNumber = async (timestamp: number): Promise<number> => {
  try {
    const apiKey = process.env.BASESCAN_API_KEY;
    if (!apiKey) {
      logger.warn(
        "BaseScan API key is missing, falling back to generated count"
      );
      return 0;
    }

    // Clamp timestamp to current time if in the future
    const nowSec = Math.floor(Date.now() / 1000);
    if (timestamp > nowSec) {
      timestamp = nowSec;
    }

    const response = await axiosInstance.get(etherscanV2Url, {
      params: {
        chainid: 8453, // Base Mainnet
        module: "block",
        action: "getblocknobytime",
        timestamp: timestamp,
        closest: "before",
        apikey: apiKey,
      },
    });
    let blockNumber = 0;
    if (response.data?.status === "1") {
      blockNumber = response.data.result;
    } else if (response.data?.status === "0") {
      logger.warn(
        `Unexpected response from Etherscan V2 API while fetching block number at ${timestamp}: ${JSON.stringify(
          response.data.message
        )}`
      );
      return 0;
    }
    logger.info(`Fetched block number at ${timestamp}: ${blockNumber}`);
    return Number(blockNumber);
  } catch (error) {
    logger.error(`Error getting block number at ${timestamp}:`, error);
    return 0;
  }
};
