import cron from "node-cron";
import Token from "../models/TokenList";
import TokenHolders from "../models/TokenHolders";
import axios from "axios";
import logger from "../config/logger";

const BATCH_SIZE = 10;
const BATCH_INTERVAL_MS = 2 * 60 * 1000; // 2 minutes

async function fetchAllHoldersFromEtherscan(tokenAddress: string) {
  const apiKey = process.env.BASESCAN_API_KEY;
  const etherscanV2Url = "https://api.etherscan.io/v2/api";
  let allHolders: Array<{
    TokenHolderAddress: string;
    TokenHolderQuantity: string;
  }> = [];
  let currentPage = 1;
  let keepFetching = true;

  while (keepFetching) {
    const response = await axios.get(etherscanV2Url, {
      params: {
        chainid: 8453,
        module: "token",
        action: "tokenholderlist",
        contractaddress: tokenAddress,
        apikey: apiKey,
        page: currentPage,
        offset: 1000,
      },
    });
    const holders = response.data.result;
    if (holders && holders.length > 0) {
      allHolders = allHolders.concat(holders);
      currentPage++;
      if (holders.length < 1000) keepFetching = false;
    } else {
      keepFetching = false;
    }
  }

  // Sort by quantity (descending) using BigInt for large numbers
  allHolders.sort((a, b) => {
    const aQty = BigInt(a.TokenHolderQuantity);
    const bQty = BigInt(b.TokenHolderQuantity);
    if (aQty > bQty) return -1;
    if (aQty < bQty) return 1;
    return 0;
  });
  return allHolders;
}

async function updateTokenHolderBatch(tokenBatch: any[]) {
  for (const token of tokenBatch) {
    try {
      const holders = await fetchAllHoldersFromEtherscan(
        token.isGraduated ? token.AgentToken : token.contractAddress
      );
      await TokenHolders.updateOne(
        {
          tokenAddress: token.isGraduated
            ? token.AgentToken
            : token.contractAddress,
        },
        { $set: { holders, updatedAt: new Date() } },
        { upsert: true }
      );
      logger.info(
        `Updated holders for ${
          token.isGraduated ? token.AgentToken : token.contractAddress
        }`
      );
    } catch (err) {
      logger.error(
        `Failed to update holders for ${
          token.isGraduated ? token.AgentToken : token.contractAddress
        }:`,
        err
      );
    }
  }
}

export async function startBatchUpdateJob() {
  const tokens = await Token.find({});
  for (let i = 0; i < tokens.length; i += BATCH_SIZE) {
    const batch = tokens.slice(i, i + BATCH_SIZE);
    await updateTokenHolderBatch(batch);
    if (i + BATCH_SIZE < tokens.length) {
      await new Promise((resolve) => setTimeout(resolve, BATCH_INTERVAL_MS));
    }
  }
}

// Schedule with node-cron: every 10 minutes
cron.schedule("*/10 * * * *", async () => {
  logger.info("Starting scheduled token holders update job...");
  await startBatchUpdateJob();
});

// Run once on server startup
startBatchUpdateJob();
