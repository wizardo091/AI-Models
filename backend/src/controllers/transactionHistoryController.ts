import { Request, Response } from "express";
import axios from "axios";
import Token from "../models/TokenList";

// Controller function to get transaction history
const getTransactionHistory = async (req: Request, res: Response) => {
  try {
    const address = req.query.address as string;
    const contractAddress = req.query.contractAddress as string;
    const page = parseInt(req.query.page as string) || 1;
    const offset = parseInt(req.query.offset as string) || 100;

    console.log(
      "Transaction History - Address:",
      address,
      "Contract:",
      contractAddress
    );

    if (!address) {
      return res.status(400).json({
        success: false,
        message: "Wallet address is required",
      });
    }

    // Get Base Scan API key from environment variables
    const BASESCAN_API_KEY = process.env.BASESCAN_API_KEY;
    if (!BASESCAN_API_KEY) {
      return res.status(500).json({
        success: false,
        message: "BaseScan API key not configured",
      });
    }

    // Base Scan API endpoint for token transactions
    const baseUrl = "https://api.etherscan.io/v2/api";

    try {
      let response;

      if (contractAddress) {
        // Get token-specific transactions
        response = await axios.get(baseUrl, {
          params: {
            chainid: 8453, // Base Mainnet
            module: "account",
            action: "tokentx",
            contractaddress: contractAddress,
            address: address,
            page: page,
            offset: offset,
            sort: "desc",
            apikey: BASESCAN_API_KEY,
          },
        });
      } else {
        // Get all transactions for the address
        response = await axios.get(baseUrl, {
          params: {
            chainid: 8453, // Base Mainnet
            module: "account",
            action: "tokentx",
            address: address,
            page: page,
            offset: offset,
            sort: "desc",
            apikey: BASESCAN_API_KEY,
          },
        });
      }

      if (response.data.status !== "1") {
        console.error("BaseScan API error:", response.data.message);
        return res.status(200).json({
          success: true,
          data: {
            transactions: [],
            totalCount: 0,
          },
          message: "No transactions found or API error",
        });
      }

      const transactions = response.data.result || [];
      //   const tokensList = await Token.find({});
      //   console.log("tokensList", tokensList);

      // Transform and filter for swap-like transactions
      const transformedTransactions = transactions
        .filter(
          (tx: any) =>
            !tx.tokenSymbol?.includes("TestPacaToken") &&
            !tx.tokenSymbol?.includes("USDC") &&
            tx.tokenSymbol?.startsWith("$")
        )
        .map((tx: any) => ({
          hash: tx.hash,
          blockNumber: tx.blockNumber,
          timeStamp: parseInt(tx.timeStamp) * 1000,
          from: tx.from,
          to: tx.to,
          value: tx.value,
          tokenName: tx.tokenName,
          tokenSymbol: tx.tokenSymbol,
          tokenDecimal: tx.tokenDecimal,
          contractAddress: tx.contractAddress,
          gasUsed: tx.gasUsed,
          gasPrice: tx.gasPrice,
          txreceipt_status: tx.txreceipt_status,
        }));
      //   console.log("transformedTransactions", transformedTransactions);

      return res.status(200).json({
        success: true,
        data: {
          transactions: transformedTransactions,
          totalCount: transformedTransactions.length,
          page: page,
          offset: offset,
        },
        message: "Transaction history retrieved successfully",
      });
    } catch (apiError) {
      console.error("Error calling BaseScan API:", apiError);
      return res.status(500).json({
        success: false,
        message: "Error fetching transaction data from BaseScan API",
      });
    }
  } catch (error) {
    console.error("Error getting transaction history:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching transaction history",
    });
  }
};

// Controller function to get all swap transactions for a specific token (for models page)
const getTokenSwapHistory = async (req: Request, res: Response) => {
  try {
    const contractAddress = req.query.contractAddress as string;
    const page = parseInt(req.query.page as string) || 1;
    const offset = parseInt(req.query.offset as string) || 100;

    // console.log("Token Swap History - Contract:", contractAddress);

    if (!contractAddress) {
      return res.status(400).json({
        success: false,
        message: "Contract address is required",
      });
    }

    // Get Base Scan API key from environment variables
    const BASESCAN_API_KEY = process.env.BASESCAN_API_KEY;
    if (!BASESCAN_API_KEY) {
      return res.status(500).json({
        success: false,
        message: "BaseScan API key not configured",
      });
    }

    const baseUrl = "https://api.etherscan.io/v2/api";

    try {
      // Get all token transfers for this contract (shows all users' swaps)
      const response = await axios.get(baseUrl, {
        params: {
          chainid: 8453, // Base Mainnet
          module: "account",
          action: "tokentx",
          contractaddress: contractAddress,
          page: page,
          offset: offset,
          sort: "desc",
          apikey: BASESCAN_API_KEY,
        },
      });

      if (response.data.status !== "1") {
        console.error("BaseScan API error:", response.data.message);
        return res.status(200).json({
          success: true,
          data: {
            transactions: [],
            totalCount: 0,
          },
          message: "No transactions found or API error",
        });
      }

      const transactions = response.data.result || [];
      const tokensList = await Token.find({});
      // console.log("tokensList", tokensList);

      // Transform and filter for swap-like transactions
      const transformedTransactions = transactions
        .filter(
          (tx: any) =>
            !tx.tokenSymbol?.includes("TestPacaToken") &&
            !tx.tokenSymbol?.includes("USDC") &&
            tx.tokenSymbol?.startsWith("$")
        )
        .map((tx: any) => ({
          hash: tx.hash,
          blockNumber: tx.blockNumber,
          timeStamp: parseInt(tx.timeStamp) * 1000,
          from: tx.from,
          to: tx.to,
          value: tx.value,
          tokenName: tx.tokenName,
          tokenSymbol: tx.tokenSymbol,
          tokenDecimal: tx.tokenDecimal,
          contractAddress: tx.contractAddress,
          gasUsed: tx.gasUsed,
          gasPrice: tx.gasPrice,
          txreceipt_status: tx.txreceipt_status,
        }));
      // console.log("transformedTransactions", transformedTransactions);

      return res.status(200).json({
        success: true,
        data: {
          transactions: transformedTransactions,
          totalCount: transformedTransactions.length,
          page: page,
          offset: offset,
        },
        message: "Token swap history retrieved successfully",
      });
    } catch (apiError) {
      console.error("Error calling BaseScan API:", apiError);
      return res.status(500).json({
        success: false,
        message: "Error fetching transaction data from BaseScan API",
      });
    }
  } catch (error) {
    console.error("Error getting token swap history:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching transaction history",
    });
  }
};

export { getTransactionHistory, getTokenSwapHistory };
