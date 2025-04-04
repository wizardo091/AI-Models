import { Request, Response } from "express";
import tokenService from "../services/tokenService";
import logger from "../config/logger";

// Cache configuration
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
let cachedTokens: any[] | null = null;
let lastFetchTime: number = 0;

export const getAllTokens = async (req: Request, res: Response) => {
  try {
    logger.info("Token controller called - getAllTokens");

    // Check if we have valid cached data
    const now = Date.now();
    if (cachedTokens && now - lastFetchTime < CACHE_DURATION) {
      logger.info(`Returning ${cachedTokens.length} cached tokens`);
      return res.json(cachedTokens);
    }

    // If cache is invalid or missing, fetch new data
    const tokens = await tokenService.getAllTokens();
    logger.info(`Retrieved ${tokens.length} tokens from service`);

    // Deduplicate tokens based on contractAddress
    const seen = new Map();
    const uniqueTokens = [];

    for (const token of tokens) {
      if (token.contractAddress && !seen.has(token.contractAddress)) {
        seen.set(token.contractAddress, true);
        uniqueTokens.push(token);
      }
    }

    // Update cache
    cachedTokens = uniqueTokens;
    lastFetchTime = now;

    res.json(uniqueTokens);
  } catch (error) {
    logger.error("Error in getAllTokens controller:", error);

    // If we have cached data, return it even on error
    if (cachedTokens) {
      logger.info("Returning cached tokens due to error");
      return res.json(cachedTokens);
    }

    res
      .status(500)
      .json({
        error: "Failed to fetch tokens",
        details: error instanceof Error ? error.message : String(error),
      });
  }
};

export const getTokenHolders = async (req: Request, res: Response) => {
  const { tokenAddress } = req.params;
  const { limit, cursor } = req.query;

  try {
    logger.info(
      `Token controller called - getTokenHolders for ${tokenAddress}`
    );

    // Call the tokenService to get real holder data
    const holdersData = await tokenService.getTokenHolders(
      tokenAddress,
      parseInt(limit as string) || 20,
      (cursor as string) || undefined
    );

    res.json(holdersData);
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

    // Call the tokenService to get real holder data
    const data = await tokenService.getTokenGraduationStatus(tokenAddress);

    res.json(data);
  } catch (error) {
    logger.error("Error in getTokenHolders controller:", error);
    res.status(500).json({
      error: "Failed to fetch token holders",
      details: error instanceof Error ? error.message : String(error),
    });
  }
};
