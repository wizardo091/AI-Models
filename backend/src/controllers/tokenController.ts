import { Request, Response } from "express";
import tokenService from "../services/tokenService";
import axios from "axios";

export const getAllTokens = async (req: Request, res: Response) => {
  try {
    const tokens = await tokenService.getAllTokens();
    res.json(tokens);
  } catch (error) {
    console.error("Error fetching tokens:", error);
    res.status(500).json({ error: "Failed to fetch tokens" });
  }
};

export const getTokenHolders = async (req: Request, res: Response) => {
  const { tokenAddress } = req.params;
  const { limit } = req.query;
  const cursor = req.headers["x-cursor"]; // Retrieve cursor from request headers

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
