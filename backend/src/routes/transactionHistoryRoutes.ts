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

/**
 * @swagger
 * /api/transaction-history/wallet:
 *   get:
 *     summary: Get transaction history for a wallet
 *     description: Retrieve transaction history for a specific wallet address
 *     tags: [Transaction History]
 *     parameters:
 *       - in: query
 *         name: address
 *         required: true
 *         schema:
 *           type: string
 *         description: The wallet address to get transaction history for
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Number of transactions per page
 *     responses:
 *       200:
 *         description: Transaction history retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 transactions:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       hash:
 *                         type: string
 *                       from:
 *                         type: string
 *                       to:
 *                         type: string
 *                       value:
 *                         type: string
 *                       timestamp:
 *                         type: string
 *                 total:
 *                   type: integer
 *       400:
 *         description: Invalid wallet address
 *       500:
 *         description: Internal server error
 */
router.get("/wallet", getTransactionHistory);

/**
 * @swagger
 * /api/transaction-history/token-swaps:
 *   get:
 *     summary: Get token swap history
 *     description: Retrieve all swap transactions for a specific token
 *     tags: [Transaction History]
 *     parameters:
 *       - in: query
 *         name: tokenAddress
 *         required: true
 *         schema:
 *           type: string
 *         description: The token contract address
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Number of transactions per page
 *     responses:
 *       200:
 *         description: Token swap history retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 swaps:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       hash:
 *                         type: string
 *                       amountIn:
 *                         type: string
 *                       amountOut:
 *                         type: string
 *                       timestamp:
 *                         type: string
 *                 total:
 *                   type: integer
 *       400:
 *         description: Invalid token address
 *       500:
 *         description: Internal server error
 */
router.get("/token-swaps", getTokenSwapHistory);

export default router;
