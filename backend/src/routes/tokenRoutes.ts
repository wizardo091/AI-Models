import express from "express";
import {
  getAllTokens,
  getTokenHolders,
  getTokenGraduationStatus,
  createToken,
  updateTokenAges,
  tokenCreationWebhook,
  getTokenDetails,
} from "../controllers/tokenController";
import logger from "../config/logger";

const router = express.Router();

// Add health endpoint
router.get("/health", (_req, res) => {
  logger.info("Token health endpoint called");
  res.json({ status: "success", message: "Token service is healthy" });
});

/**
 * @swagger
 * /api/tokens:
 *   get:
 *     summary: Get all tokens
 *     description: Retrieve a list of all tokens in the system
 *     tags: [Tokens]
 *     responses:
 *       200:
 *         description: List of tokens retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 value:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       Token:
 *                         type: string
 *                         description: Token name
 *                       MarketCap:
 *                         type: string
 *                         description: Market capitalization
 *                       priceInPaca:
 *                         type: number
 *                         description: Price in PACA
 *                       priceInUSD:
 *                         type: number
 *                         description: Price in USD
 *       500:
 *         description: Internal server error
 */
router.get("/", getAllTokens);

/**
 * @swagger
 * /api/tokens/holders/{tokenAddress}:
 *   get:
 *     summary: Get token holders
 *     description: Retrieve a list of holders for a specific token
 *     tags: [Tokens]
 *     parameters:
 *       - in: path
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
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Number of items per page
 *     responses:
 *       200:
 *         description: Token holders retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 holders:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       TokenHolderAddress:
 *                         type: string
 *                       TokenHolderQuantity:
 *                         type: string
 *                 total:
 *                   type: integer
 *       404:
 *         description: Token not found
 *       500:
 *         description: Internal server error
 */
router.get("/holders/:tokenAddress", getTokenHolders);

/**
 * @swagger
 * /api/tokens/graduation/{tokenAddress}:
 *   get:
 *     summary: Get token graduation status
 *     description: Check if a token has achieved singularity (graduation)
 *     tags: [Tokens]
 *     parameters:
 *       - in: path
 *         name: tokenAddress
 *         required: true
 *         schema:
 *           type: string
 *         description: The token contract address
 *     responses:
 *       200:
 *         description: Graduation status retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 isGraduated:
 *                   type: boolean
 *                   description: Whether the token has achieved singularity
 *       404:
 *         description: Token not found
 *       500:
 *         description: Internal server error
 */
router.get("/graduation/:tokenAddress", getTokenGraduationStatus);

/**
 * @swagger
 * /api/tokens/tokenDetails/{creator}/{model}:
 *   get:
 *     summary: Get token details by creator and model
 *     description: Retrieve detailed information about a specific token
 *     tags: [Tokens]
 *     parameters:
 *       - in: path
 *         name: creator
 *         required: true
 *         schema:
 *           type: string
 *         description: The creator's name
 *       - in: path
 *         name: model
 *         required: true
 *         schema:
 *           type: string
 *         description: The model name
 *     responses:
 *       200:
 *         description: Token details retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 Token:
 *                   type: string
 *                 MarketCap:
 *                   type: string
 *                 Price:
 *                   type: number
 *                 priceInPaca:
 *                   type: number
 *       404:
 *         description: Token not found
 *       500:
 *         description: Internal server error
 */
router.get("/tokenDetails/:creator/:model", getTokenDetails);

// New routes for token creation and management
router.post("/create", createToken);
router.post("/webhook/created", tokenCreationWebhook);
router.post("/update-ages", updateTokenAges);

export default router;
