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

// Original route
router.get("/getHolding", getPortfolio);

export default router;
