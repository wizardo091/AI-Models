import express from "express";
import {
  addTokenToSchedule,
  removeTokenFromSchedule,
  getScheduledJobs,
} from "../controllers/priceHistory.controller";

const router = express.Router();

/**
 * @swagger
 * /api/price-history/schedule/{tokenAddress}:
 *   post:
 *     summary: Schedule a token for price history updates
 *     description: Add a token to the price history tracking schedule
 *     tags: [Price History]
 *     parameters:
 *       - in: path
 *         name: tokenAddress
 *         required: true
 *         schema:
 *           type: string
 *         description: The token contract address to schedule
 *     responses:
 *       200:
 *         description: Token scheduled successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       400:
 *         description: Invalid token address
 *       500:
 *         description: Internal server error
 */
router.post("/schedule/:tokenAddress", addTokenToSchedule);

/**
 * @swagger
 * /api/price-history/schedule/{tokenAddress}:
 *   delete:
 *     summary: Remove a token from price history schedules
 *     description: Remove a token from the price history tracking schedule
 *     tags: [Price History]
 *     parameters:
 *       - in: path
 *         name: tokenAddress
 *         required: true
 *         schema:
 *           type: string
 *         description: The token contract address to remove from schedule
 *     responses:
 *       200:
 *         description: Token removed from schedule successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       404:
 *         description: Token not found in schedule
 *       500:
 *         description: Internal server error
 */
router.delete("/schedule/:tokenAddress", removeTokenFromSchedule);

/**
 * @swagger
 * /api/price-history/schedule/{tokenAddress}:
 *   get:
 *     summary: Get scheduled jobs for a token
 *     description: Retrieve scheduled price history update jobs for a specific token
 *     tags: [Price History]
 *     parameters:
 *       - in: path
 *         name: tokenAddress
 *         required: true
 *         schema:
 *           type: string
 *         description: The token contract address
 *     responses:
 *       200:
 *         description: Scheduled jobs retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 jobs:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       tokenAddress:
 *                         type: string
 *                       schedule:
 *                         type: string
 *                       lastRun:
 *                         type: string
 *       404:
 *         description: Token not found
 *       500:
 *         description: Internal server error
 */
router.get("/schedule/:tokenAddress", getScheduledJobs);

export default router;
