import { Request, Response } from "express";
import axios from "axios";

import tokenService from "../services/tokenService";

// Controller function to get portfolio data
const getPortfolio = async (req: Request, res: Response) => {
  try {
    // For debugging, return a basic response
    console.log("Portfolio controller called - getPortfolio");
    
    // Try to get tokens list, but don't fail if it doesn't work
    let tokensList;
    try {
      tokensList = await tokenService.getAllTokens();
      console.log(`Retrieved ${tokensList.length} tokens`);
    } catch (error) {
      console.error("Error fetching tokens list:", error);
      tokensList = [];
    }
    
    const address = req.query.address as string;
    console.log("Address from query:", address);

    // If no address, return a mock response
    if (!address) {
      return res.status(200).json({
        success: true,
        data: {
          portfolioItems: [
            {
              name: "PACA",
              symbol: "PACA",
              contractAddress: "0x123...",
              balance: 100,
              tokenDivisor: 18,
              MarketCap: "$1,000,000",
              hrChg24: "+5%",
              imgurl: "",
              TVL: "$500,000",
              Holders: "1,000",
              website: "https://example.com",
              isGraduated: false,
              graduationTime: 0,
              Token: "PACA"
            }
          ],
          totalValue: 0,
          walletAddress: "0x000...mock",
        },
        message: "Mock portfolio retrieved successfully",
      });
    }

    // Get Base Scan API key from environment variables
    const BASESCAN_API_KEY = process.env.BASESCAN_API_KEY;

    // For now, return a mock response while we debug the full portfolio functionality
    return res.status(200).json({
      success: true,
      data: {
        portfolioItems: [
          {
            name: "PACA",
            symbol: "PACA",
            contractAddress: "0x123...",
            balance: 100,
            tokenDivisor: 18,
            MarketCap: "$1,000,000",
            hrChg24: "+5%",
            imgurl: "",
            TVL: "$500,000",
            Holders: "1,000",
            website: "https://example.com",
            isGraduated: false,
            graduationTime: 0,
            Token: "PACA"
          }
        ],
        totalValue: 0,
        walletAddress: address,
      },
      message: "Portfolio retrieved successfully",
    });
  } catch (err) {
    console.error("Error in getPortfolio controller:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: err instanceof Error ? err.message : String(err),
    });
  }
};

export default getPortfolio;
