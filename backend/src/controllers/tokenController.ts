import { Request, Response } from "express";
import tokenService from "../services/tokenService";
import logger from "../config/logger";
import Token from "../models/TokenList";
import { TokenInfo } from "../types/token";
import TokenAge from "../models/TokenAge";
import axios from "axios";
import TokenHolders from "../models/TokenHolders";

// Cache configuration
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
let cachedTokens: TokenInfo[] | null = null;
let lastFetchTime: number = 0;

// Periodic token update function
(function updateTokensPeriodically() {
  async function updateTokens() {
    try {
      logger.info("Starting periodic token update");

      // Fetch tokens from external service
      const tokens = await tokenService.getAllTokens();

      // Deduplicate tokens based on contractAddress
      const seen = new Map();
      const uniqueTokens = tokens.filter((token) => {
        if (token.contractAddress && !seen.has(token.contractAddress)) {
          seen.set(token.contractAddress, true);
          return true;
        }
        return false;
      });

      // Update or insert tokens in MongoDB
      for (const token of uniqueTokens) {
        const tokenAge = await TokenAge.findOne({
          $or: [
            { tokenAddress: token.contractAddress },
            { ticker: token.Token },
          ],
        });

        await Token.findOneAndUpdate(
          { contractAddress: token.contractAddress },
          {
            $set: {
              Token: token.Token,
              AgentToken: token.AgentToken,
              MarketCap: token.MarketCap,
              hrChg24: token.hrChg24,
              imgurl: token.imgurl,
              TVL: token.TVL,
              volume24h: token.volume24h,
              Holders: token.Holders,
              contractAddress: token.contractAddress,
              website: token.website,
              isGraduated: token.isGraduated,
              graduationTime: token.graduationTime,
              priceInPaca: token.priceInPaca,
              priceInUSD: token.priceInUSD,
              verifiedAt: token.verifiedAt,
              warningMessage: token.warningMessage,
              tokenAge: token.tokenAge,
              lastUpdated: new Date(),
              TotalSupply: token.TotalSupply,
              CirculatingSupply: token.CirculatingSupply,
              createdAt: tokenAge?.creationDate || "N/A",
            },
          },
          {
            upsert: true,
            new: true,
            setDefaultsOnInsert: true,
          }
        );
        // Check if token exists in PriceHistory collection and add if not present
        /*try {
          const existsInPriceHistory = await PriceHistory.findOne({
            tokenAddress: token.contractAddress,
          });

          if (!existsInPriceHistory && token.contractAddress) {
            logger.info(
              `Adding token ${token.contractAddress} to PriceHistory collection`
            );

            // Create a minimal entry in PriceHistory collection
            await PriceHistory.create({
              tokenAddress: token.contractAddress,
              historyData: [],
              resolution: "1",
            });
          }
        } catch (priceHistoryError) {
          console.log(priceHistoryError, "priceHistoryError");
          logger.error(
            `Error updating PriceHistory for token ${token.contractAddress}:`,
            priceHistoryError
          );
          // Continue with the next token even if this one fails
        }*/
      }

      logger.info(`Updated/Inserted ${uniqueTokens.length} tokens in MongoDB`);
    } catch (error) {
      logger.error("Error in periodic token update:", error);
    }
  }

  // Run immediately and then every 15 seconds
  updateTokens();
  setInterval(updateTokens, 15 * 1000);
})();

// Function to fetch contract creation data from Etherscan
const fetchContractCreationData = async (contractAddress: string) => {
  try {
    const url = `https://api.etherscan.io/v2/api?chainid=8453&module=contract&action=getcontractcreation&contractaddresses=${contractAddress}&apikey=${process.env.BASESCAN_API_KEY}`;

    const response = await axios.get(url);

    if (
      response.data.status === "1" &&
      response.data.result &&
      response.data.result.length > 0
    ) {
      const contractData = response.data.result[0];
      // Convert Unix timestamp to Date
      const creationDate = new Date(parseInt(contractData.timestamp) * 1000);
      return {
        creationDate,
        txHash: contractData.txHash,
        blockNumber: contractData.blockNumber,
        contractCreator: contractData.contractCreator,
      };
    }
    return null;
  } catch (error) {
    logger.error(
      `Error fetching contract creation data for ${contractAddress}:`,
      error
    );
    return null;
  }
};

export const getAllTokens = async (req: Request, res: Response) => {
  try {
    logger.info("Token controller called - getAllTokens");

    // Check if we have valid cached data
    const now = Date.now();
    // if (cachedTokens && now - lastFetchTime < CACHE_DURATION) {
    //   logger.info(`Returning ${cachedTokens.length} cached tokens`);
    //   return res.json(cachedTokens);
    // }

    // Fetch from MongoDB
    const tokens = (await Token.find().lean()) as unknown as TokenInfo[];
    logger.info(`Retrieved ${tokens.length} tokens from MongoDB`);

    // Fetch token age information and merge with tokens
    const tokensWithAge = await Promise.all(
      tokens.map(async (token) => {
        try {
          // Find token age by contract address or ticker
          let tokenAge = await TokenAge.findOne({
            $or: [
              { tokenAddress: token.contractAddress },
              { ticker: "$" + token.Token },
            ],
          }).lean();

          // If tokenAge doesn't exist or doesn't have creationDate, fetch from Etherscan
          if (!tokenAge?.creationDate && token.contractAddress) {
            logger.info(
              `Fetching contract creation data for ${token.contractAddress} from Etherscan`
            );

            const contractData = await fetchContractCreationData(
              token.contractAddress
            );

            if (contractData) {
              // Update or create TokenAge record with Etherscan data
              const updatedTokenAge = await TokenAge.findOneAndUpdate(
                {
                  $or: [
                    { tokenAddress: token.contractAddress },
                    { ticker: "$" + token.Token },
                  ],
                },
                {
                  $set: {
                    tokenAddress: token.contractAddress,
                    ticker: "$" + token.Token,
                    creationDate: contractData.creationDate,
                    txHash: contractData.txHash,
                    blockNumber: contractData.blockNumber,
                    contractCreator: contractData.contractCreator,
                  },
                },
                {
                  upsert: true,
                  new: true,
                }
              ).lean();

              tokenAge = updatedTokenAge;
              logger.info(
                `Updated TokenAge for ${token.contractAddress} with Etherscan data`
              );
            }
          }

          // Merge token age information
          return {
            ...token,
            creationDate: tokenAge?.creationDate || null,
            tokenAgeFromDb: tokenAge?.creationDate
              ? Math.floor(
                  (Date.now() - new Date(tokenAge.creationDate).getTime()) /
                    (1000 * 60 * 60 * 24)
                )
              : null, // Age in days
          };
        } catch (error) {
          logger.error(
            `Error fetching token age for ${token.contractAddress}:`,
            error
          );
          // Return token without age info if there's an error
          return {
            ...token,
            creationDate: null,
            tokenAgeFromDb: null,
          };
        }
      })
    );

    // Update cache
    cachedTokens = tokensWithAge;
    lastFetchTime = now;

    res.json(tokensWithAge);
  } catch (error) {
    logger.error("Error in getAllTokens controller:", error);

    // If we have cached data, return it even on error
    if (cachedTokens) {
      logger.info("Returning cached tokens due to error");
      return res.json(cachedTokens);
    }

    res.status(500).json({
      error: "Failed to fetch tokens",
      details: error instanceof Error ? error.message : String(error),
    });
  }
};

export const getTokenHolders = async (req: Request, res: Response) => {
  const { tokenAddress } = req.params;
  const { page, offset } = req.query;
  const pageNum = parseInt(page as string) || 1;
  const pageSize = parseInt(offset as string) || 20;

  try {
    const record = await TokenHolders.findOne({ tokenAddress });
    if (!record) {
      return res
        .status(404)
        .json({ error: "No holder data found for this token." });
    }
    const start = (pageNum - 1) * pageSize;
    const paginated = record.holders.slice(start, start + pageSize);
    res.json({
      status: "1",
      holders: paginated,
      total: record.holders.length,
      updatedAt: record.updatedAt,
    });
  } catch (error) {
    logger.error("Error in getTokenHolders controller:", error);
    res.status(500).json({
      error: "Failed to fetch token holders",
      details: error instanceof Error ? error.message : String(error),
    });
  }
};

export const getTokenGraduationStatus = async (req: Request, res: Response) => {
  const { tokenAddress } = req.params;

  try {
    logger.info(
      `Token controller called - getTokenGraduationStatus for ${tokenAddress}`
    );

    const data = await tokenService.getTokenGraduationStatus(tokenAddress);

    res.json(data);
  } catch (error) {
    logger.error("Error in getTokenGraduationStatus controller:", error);
    res.status(500).json({
      error: "Failed to fetch token graduation status",
      details: error instanceof Error ? error.message : String(error),
    });
  }
};

/**
 * Get Token Details matching the creator and model from the request
 */
export const getTokenDetails = async (req: Request, res: Response) => {
  const { creator, model } = req.params;

  if (!creator || !model) {
    return res
      .status(400)
      .json({ error: "Missing creator or model parameter" });
  }

  const modelUrl = `https://huggingface.co/${creator}/${model}`;

  try {
    logger.info(`Fetching token address for ${modelUrl}`);

    const token = await Token.findOne({ website: modelUrl });

    if (!token) {
      return res.status(404).json({ error: "Token not found" });
    }

    return res.status(200).json(token.toObject());
  } catch (error) {
    logger.error("Failed to fetch token address:", error);
    return res.status(500).json({
      error: "Internal server error",
      details: error instanceof Error ? error.message : String(error),
    });
  }
};

/**
 * Create a new token and save to database
 */
export const createToken = async (req: Request, res: Response) => {
  try {
    const {
      modelName,
      ticker,
      huggingFaceLink,
      tokenAddress,
      transactionHash,
      creatorAddress,
    } = req.body;

    // Validate required fields
    if (
      !modelName ||
      !ticker ||
      !huggingFaceLink ||
      !tokenAddress ||
      !transactionHash ||
      !creatorAddress
    ) {
      return res.status(400).json({
        error: "Missing required fields",
        required: [
          "modelName",
          "ticker",
          "huggingFaceLink",
          "tokenAddress",
          "transactionHash",
          "creatorAddress",
        ],
      });
    }

    logger.info(
      `Token creation request received for: ${modelName} (${ticker})`
    );

    // Create token using the service
    const newToken = await tokenService.createToken({
      modelName,
      ticker,
      huggingFaceLink,
      tokenAddress,
      transactionHash,
      creatorAddress,
    });

    logger.info(`Token created successfully: ${newToken._id}`);

    res.status(201).json({
      success: true,
      message: "Token created successfully",
      data: newToken,
    });
  } catch (error) {
    logger.error("Error in createToken controller:", error);
    res.status(500).json({
      error: "Failed to create token",
      details: error instanceof Error ? error.message : String(error),
    });
  }
};

/**
 * Update token ages for all tokens
 */
export const updateTokenAges = async (req: Request, res: Response) => {
  try {
    logger.info("Token age update request received");

    await tokenService.updateAllTokenAges();

    res.json({
      success: true,
      message: "Token ages updated successfully",
    });
  } catch (error) {
    logger.error("Error in updateTokenAges controller:", error);
    res.status(500).json({
      error: "Failed to update token ages",
      details: error instanceof Error ? error.message : String(error),
    });
  }
};

/**
 * Webhook endpoint for token creation from frontend
 */
export const tokenCreationWebhook = async (req: Request, res: Response) => {
  try {
    const { ticker, tokenAddress } = req.body;

    // Validate required fields
    if (!ticker || !tokenAddress) {
      return res.status(400).json({
        error: "Missing required fields",
        required: ["ticker", "tokenAddress"],
      });
    }

    logger.info(
      `Token creation webhook received for: ${ticker} (${tokenAddress})`
    );

    // Update token age
    const tokenAge = await TokenAge.create({
      ticker,
      tokenAddress,
      creationDate: new Date(),
    });
    console.log(tokenAge, "tokenAge");

    logger.info(`Token created successfully via webhook: ${tokenAddress}`);

    res.status(201).json({
      success: true,
      message: "Token created successfully",
      data: {
        ticker,
        tokenAddress,
        creationDate: new Date(),
      },
    });
  } catch (error) {
    logger.error("Error in tokenCreationWebhook controller:", error);
    res.status(500).json({
      error: "Failed to create token",
      details: error instanceof Error ? error.message : String(error),
    });
  }
};
