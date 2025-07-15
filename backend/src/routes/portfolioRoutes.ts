import express from "express";
import getPortfolio from "../controllers/portfolioController";
import logger from "../config/logger";

const router = express.Router();

// Add health endpoint
router.get("/health", (_req, res) => {
  logger.info("Portfolio health endpoint called");
  res.json({ status: "success", message: "Portfolio service is healthy" });
});

// Debug route to verify the router is working
router.get("/", (req, res) => {
  res.status(200).json({ message: "Portfolio router is working" });
});

/**
 * @swagger
 * /api/portfolio/getHolding:
 *   get:
 *     summary: Get portfolio holdings
 *     description: Retrieve portfolio holdings for a specific wallet address
 *     tags: [Portfolio]
 *     parameters:
 *       - in: query
 *         name: address
 *         required: true
 *         schema:
 *           type: string
 *         description: The wallet address to get portfolio for
 *     responses:
 *       200:
 *         description: Portfolio holdings retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 holdings:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       tokenAddress:
 *                         type: string
 *                       tokenName:
 *                         type: string
 *                       balance:
 *                         type: string
 *                       value:
 *                         type: string
 *                 totalValue:
 *                   type: string
 *       400:
 *         description: Invalid wallet address
 *       500:
 *         description: Internal server error
 */
router.get("/getHolding", getPortfolio);

export default router;
