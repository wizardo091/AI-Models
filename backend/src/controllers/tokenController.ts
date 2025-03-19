import { Request, Response } from "express";
import tokenService from "../services/tokenService";
import axios from "axios";

export const getAllTokens = async (req: Request, res: Response) => {
  try {
    const tokens = await tokenService.getAllTokens();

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
    console.error("Error fetching tokens:", error);
    return res.status(500).json({ error: "Failed to fetch tokens" });
  }
};

export const getTokenHolders = async (req: Request, res: Response) => {
  const { tokenAddress } = req.params;
  const { limit, cursor } = req.query;

  try {
    const response = await axios.get(
      `https://deep-index.moralis.io/api/v2.2/erc20/${tokenAddress}/owners`,
      {
        params: {
          chain: "base",
          limit: limit,
          cursor: cursor || undefined,
        },
        headers: {
          "X-API-Key": process.env.MORALIS_API_KEY,
        },
      }
    );

    res.json({
      nextCursor: response.data.cursor || null,
      page: response.data.page,
      page_size: response.data.page_size,
      holders: response.data.result,
    });
  } catch (error) {
    console.error("Error fetching token holders:", error);
    res.status(500).json({ error: "Failed to fetch token holders" });
  }
};
