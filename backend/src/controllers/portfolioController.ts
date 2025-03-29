import { Request, Response } from "express";
import axios from "axios";

import tokenService from "../services/tokenService";

// Controller function to get portfolio data
const getPortfolio = async (req: Request, res: Response) => {
  try {
    const tokensList = await tokenService.getAllTokens();
    console.log(tokensList);
    const address = req.query.address as string;
    console.log("Address from query:", address);

    if (!address) {
      return res.status(400).json({
        success: false,
        message: "Wallet address is required as a query parameter",
      });
    }

    // Get Base Scan API key from environment variables
    const BASESCAN_API_KEY = process.env.BASESCAN_API_KEY;

    // Base Scan API endpoint for token holdings
    const baseUrl = "https://api.etherscan.io/v2/api";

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
      throw new Error(
        response.data.message || "Failed to fetch token data from BaseScan"
      );
    }

    const tokens = response.data.result || [];
    let totalValue = 0;
    const portfolioItems = [];

    // Process each token to get its current value
    for (const token of tokens) {
      // Calculate the token balance using TokenQuantity and TokenDivisor
      const balance =
        parseFloat(token.TokenQuantity) /
        Math.pow(10, parseFloat(token.TokenDivisor));

      try {
        // Find matching token in tokensList by contract address
        const tokenInfo = tokensList.find(
          (t) =>
            t.contractAddress.toLowerCase() === token.TokenAddress.toLowerCase()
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
        // Don't send response here - just log the error and continue
      }
    }

    console.log(portfolioItems);
    // Only send response once, at the end of processing
    return res.status(200).json({
      success: true,
      data: {
        portfolioItems,
        totalValue,
        walletAddress: address,
      },
      message: "Portfolio retrieved successfully",
    });
  } catch (error) {
    console.error("Error getting portfolio data:", error);
    // Only send error response if headers haven't been sent yet
    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message: "Failed to retrieve portfolio",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }
};

export default getPortfolio;
