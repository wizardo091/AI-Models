import { Request, Response } from "express";
import axios from "axios";
import Token from "../models/TokenList";
import tokenService from "../services/tokenService";
import TokenAge from "../models/TokenAge";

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

    const tokensList = await Token.find({});
    // console.log(tokensList);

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
      // console.log("response.data", response.data);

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

      // const tokens = response.data.result || [];
      let totalValue = 0;
      const portfolioItems = [];
      console.log(tokensList);
      // Process each token to get its current value
      let tokenInResponse = response.data.result;
      // Filter tokens that exist in both lists by matching contract addresses
      const matchingTokens = tokensList.filter((token) =>
        tokenInResponse.some(
          (responseToken: any) =>
            responseToken.TokenAddress.toLowerCase() ===
            token.contractAddress.toLowerCase()
        )
      );

      for (const token of matchingTokens) {
        try {
          // console.log("tokenInResponse", tokenInResponse);

          // Calculate the token balance using TokenQuantity and TokenDivisor
          const tokenObj = tokenInResponse.filter((tokenArrayObj: any) => {
            // console.log("token:", token);
            if (
              tokenArrayObj.TokenAddress.toLowerCase() ===
              token.contractAddress.toLowerCase()
            ) {
              // console.log("tokenArray", tokenArrayObj);
              return tokenArrayObj;
            }
          });
          // console.log("tokenObj", tokenObj);
          const balance =
            parseFloat(tokenObj[0].TokenQuantity) /
            Math.pow(10, parseFloat(tokenObj[0].TokenDivisor));
          // console.log("balance", balance);
          // Find matching token in tokensList by contract address
          const tokenInfo = tokensList.find(
            (t) =>
              t.contractAddress.toLowerCase() ===
              token.contractAddress.toLowerCase()
          );

          // Only add tokens that exist in both arrays (user holdings and our token list)
          if (tokenInfo) {
            const tokenAge = await TokenAge.findOne({
              $or: [
                { tokenAddress: token.contractAddress },
                { ticker: token.Token },
              ],
            });
            portfolioItems.push({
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
              lastUpdated: new Date(),
              TotalSupply: token.TotalSupply,
              CirculatingSupply: token.CirculatingSupply,
              createdAt: tokenAge?.creationDate || "N/A",
              balance: balance,
            });
          }
        } catch (err) {
          console.error(`Error processing token ${token}:`, err);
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
