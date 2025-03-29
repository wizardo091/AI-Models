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
    const etherscanV2Url = "https://api.etherscan.io/v2/api";
    const apiKey = process.env.BASESCAN_API_KEY;

    if (!apiKey) {
      console.warn(
        "BaseScan API key is not configured, returning empty holders list"
      );
      return res.json({
        nextCursor: null,
        page: 1,
        page_size: parseInt(limit as string) || 20,
        holders: [],
      });
    }

    const response = await axios.get(etherscanV2Url, {
      params: {
        chainid: 8453, // Base Mainnet
        module: "token",
        action: "tokenholderlist",
        contractaddress: tokenAddress,
        apikey: apiKey,
        page: 1,
        offset: 1000, // Get a larger sample to enable pagination
      },
    });

    if (response.data.status !== "1") {
      console.warn(
        "Etherscan V2 API returned error status:",
        response.data.message
      );
      return res.json({
        nextCursor: null,
        page: 1,
        page_size: parseInt(limit as string) || 20,
        holders: [],
      });
    }

    // Get the data and apply pagination
    const pageSize = parseInt(limit as string) || 20;
    const cursorNum = cursor ? parseInt(cursor as string) : 0;

    // Transform the data format to match the expected format
    const holders = response.data.result
      ? response.data.result.map((holder: any) => ({
          address: holder.TokenHolderAddress,
          value: holder.TokenHolderQuantity,
        }))
      : [];

    const paginatedHolders = holders.slice(cursorNum, cursorNum + pageSize);
    const nextCursor =
      cursorNum + pageSize < holders.length
        ? (cursorNum + pageSize).toString()
        : null;

    res.json({
      nextCursor,
      page: Math.floor(cursorNum / pageSize) + 1,
      page_size: pageSize,
      holders: paginatedHolders.map(
        (holder: { address: string; value: string }) => ({
          token_address: tokenAddress,
          address: holder.address,
          balance: holder.value,
        })
      ),
    });
  } catch (error) {
    console.error("Error fetching token holders:", error);
    // Return an empty list instead of an error to prevent breaking the UI
    res.json({
      nextCursor: null,
      page: 1,
      page_size: parseInt(limit as string) || 20,
      holders: [],
    });
  }
};
