import { Request, Response } from "express";
import axios from "axios";

import tokenService from "../services/tokenService";

// Controller function to get portfolio data
const getPortfolio = async (req: Request, res: Response) => {
  try {
    const address = req.query.address as string;
    console.log("Address from query:", address);

    if (!address) {
      return res.status(200).json({
        success: true,
        data: {
          portfolioItems: [],
          totalValue: 0,
          walletAddress: "",
        },
        message: "No wallet address provided, returning empty portfolio",
      });
    }

    const tokensList = await tokenService.getAllTokens();
    console.log(tokensList);

    // Get Base Scan API key from environment variables
    const BASESCAN_API_KEY = process.env.BASESCAN_API_KEY;

    // Base Scan API endpoint for token holdings
    const baseUrl = "https://api.etherscan.io/v2/api";

    try {
      // Get token balances for the address
      const response = await axios.get(baseUrl, {
        params: {
          chainid: 8453, // Base Mainnet
          module: "account",
          action: "addresstokenbalance",
          address: address,
          apikey: BASESCAN_API_KEY,
        },
      });
      console.log(response.data);

      if (response.data.status !== "1") {
        console.error("BaseScan API error:", response.data.message);
        return res.status(200).json({
          success: true,
          data: {
            portfolioItems: [],
            totalValue: 0,
            walletAddress: address,
          },
          message: "Failed to fetch token data, returning empty portfolio",
        });
      }

      const tokens = response.data.result || [];
      let totalValue = 0;
      const portfolioItems = [];

      // Process each token to get its current value
      for (const token of tokens) {
        try {
          // Calculate the token balance using TokenQuantity and TokenDivisor
          const balance =
            parseFloat(token.TokenQuantity) /
            Math.pow(10, parseFloat(token.TokenDivisor));

          // Find matching token in tokensList by contract address
          const tokenInfo = tokensList.find(
            (t) =>
              t.contractAddress.toLowerCase() ===
              token.TokenAddress.toLowerCase()
          );

          // Only add tokens that exist in both arrays (user holdings and our token list)
          if (tokenInfo) {
            portfolioItems.push({
              name: token.TokenName,
              symbol: token.TokenSymbol,
              contractAddress: token.TokenAddress,
              balance: balance,
              tokenDivisor: token.TokenDivisor,
              // Additional fields from tokensList
              MarketCap: tokenInfo.MarketCap,
              hrChg24: tokenInfo.hrChg24,
              imgurl: tokenInfo.imgurl,
              TVL: tokenInfo.TVL,
              Holders: tokenInfo.Holders,
              website: tokenInfo.website,
              isGraduated: tokenInfo.isGraduated,
              graduationTime: tokenInfo.graduationTime,
              Token: tokenInfo.Token,
            });
          }
        } catch (err) {
          console.error(`Error processing token ${token.TokenName}:`, err);
          // Continue processing other tokens
        }
      }

      console.log(portfolioItems);
      return res.status(200).json({
        success: true,
        data: {
          portfolioItems,
          totalValue,
          walletAddress: address,
        },
        message: "Portfolio retrieved successfully",
      });
    } catch (apiError) {
      console.error("Error calling BaseScan API:", apiError);
      return res.status(200).json({
        success: true,
        data: {
          portfolioItems: [],
          totalValue: 0,
          walletAddress: address,
        },
        message: "Error fetching portfolio data, returning empty portfolio",
      });
    }
  } catch (error) {
    console.error("Error getting portfolio data:", error);
    return res.status(200).json({
      success: true,
      data: {
        portfolioItems: [],
        totalValue: 0,
        walletAddress: (req.query.address as string) || "",
      },
      message: "Error processing portfolio request, returning empty portfolio",
    });
  }
};

export default getPortfolio;
