import express from "express";
import {
  getTransactionHistory,
  getTokenSwapHistory,
} from "../controllers/transactionHistoryController";
import logger from "../config/logger";

const router = express.Router();

// Add health endpoint
router.get("/health", (_req, res) => {
  logger.info("Transaction history health endpoint called");
  res.json({
    status: "success",
    message: "Transaction history service is healthy",
  });
});

// Debug route to verify the router is working
router.get("/", (req, res) => {
  res.status(200).json({ message: "Transaction history router is working" });
});

// Get transaction history for a specific wallet
router.get("/wallet", getTransactionHistory);

// Get all swap transactions for a specific token (for models page)
router.get("/token-swaps", getTokenSwapHistory);

export default router;
