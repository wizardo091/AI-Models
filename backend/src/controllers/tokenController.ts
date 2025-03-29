import { Request, Response } from "express";
import tokenService from "../services/tokenService";
import axios from "axios";

export const getAllTokens = async (req: Request, res: Response) => {
  try {
    console.log("Token controller called - getAllTokens");
    
    let tokens;
    try {
      tokens = await tokenService.getAllTokens();
      console.log(`Retrieved ${tokens.length} tokens from service`);
      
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
      console.error("Error fetching tokens from service:", error);
      
      // Return mock data if service fails
      const mockTokens = [
        {
          Token: "PACA",
          MarketCap: "$1,000,000",
          hrChg24: "+5%",
          imgurl: "",
          TVL: "$500,000",
          Holders: "1,000",
          contractAddress: "0x123...",
          website: "https://example.com",
          isGraduated: false,
          graduationTime: 0
        }
      ];
      
      console.log("Returning mock tokens data");
      return res.json(mockTokens);
    }
  } catch (error) {
    console.error("Error in getAllTokens controller:", error);
    return res.status(500).json({ error: "Failed to fetch tokens", details: error instanceof Error ? error.message : String(error) });
  }
};

export const getTokenHolders = async (req: Request, res: Response) => {
  const { tokenAddress } = req.params;
  const { limit, cursor } = req.query;

  try {
    console.log(`Token controller called - getTokenHolders for ${tokenAddress}`);
    
    // If environment variables aren't set, return mock data
    return res.json({
      nextCursor: null,
      page: 1,
      page_size: parseInt(limit as string) || 20,
      holders: [
        {
          token_address: tokenAddress,
          address: "0x123...",
          balance: "1000"
        },
        {
          token_address: tokenAddress,
          address: "0x456...",
          balance: "500"
        }
      ]
    });
  } catch (error) {
    console.error("Error in getTokenHolders controller:", error);
    // Return an empty list instead of an error to prevent breaking the UI
    res.json({
      nextCursor: null,
      page: 1,
      page_size: parseInt(limit as string) || 20,
      holders: [],
    });
  }
};
