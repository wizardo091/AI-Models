import axios from "axios";
import logger from "../config/logger";

// Add timeout for axios requests
export const axiosInstance = axios.create({
  timeout: 10000, // 10 second timeout
});

// Retrieve the block number closest to the provided timestamp by finding the block mined just before the specified time
export const getBlockNumber = async (timestamp: number): Promise<number> => {
  try {
    const etherscanV2Url = "https://api.etherscan.io/v2/api";
    const apiKey = process.env.BASESCAN_API_KEY;

    // Check if the API key is available, if not, fall back to a generated count
    if (!apiKey) {
      logger.warn(
        "BaseScan API key is missing, falling back to generated count"
      );
      return 0;
    }

    // Fetch the block number closest to the provided timestamp
    const response = await axiosInstance.get(etherscanV2Url, {
      params: {
        chainid: 8453, // Base Mainnet
        module: "block",
        action: "getblocknobytime",
        timestamp: timestamp,
        closest: "before", // Find the block mined before the specified time
        apikey: apiKey,
      },
    });

    let blockNumber = 0;

    // Check for successful response and extract the block number
    if (response.data?.status === "1") {
      blockNumber = response.data.result;
    } else if (response.data?.status === "0") {
      // Handle unexpected response from the API
      logger.warn(
        `Unexpected response from Etherscan V2 API while fetching block number at ${timestamp}: ${JSON.stringify(
          response.data.message
        )}`
      );
      return 0;
    }

    logger.info(`Fetched block number at ${timestamp}: ${blockNumber}`);
    return blockNumber;
  } catch (error) {
    // Log error if the API request fails
    logger.error(`Error getting block number at ${timestamp}:`, error);
    return 0;
  }
};
