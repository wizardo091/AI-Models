import { Request, Response } from "express";
import tokenService from "../services/tokenService";
import logger from "../config/logger";

export const getAllTokens = async (req: Request, res: Response) => {
  try {
    logger.info("Token controller called - getAllTokens");
    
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
    
    return res.json(uniqueTokens);
  } catch (error) {
    logger.error("Error in getAllTokens controller:", error);
    return res.status(500).json({ error: "Failed to fetch tokens", details: error instanceof Error ? error.message : String(error) });
  }
};

export const getTokenHolders = async (req: Request, res: Response) => {
  const { tokenAddress } = req.params;
  const { limit, cursor } = req.query;

  try {
    logger.info(`Token controller called - getTokenHolders for ${tokenAddress}`);
    
    // Call the tokenService to get real holder data
    const holdersData = await tokenService.getTokenHolders(tokenAddress, 
      parseInt(limit as string) || 20, 
      cursor as string || undefined);
    
    return res.json(holdersData);
  } catch (error) {
    logger.error("Error in getTokenHolders controller:", error);
    return res.status(500).json({ 
      error: "Failed to fetch token holders", 
      details: error instanceof Error ? error.message : String(error) 
    });
  }
};
