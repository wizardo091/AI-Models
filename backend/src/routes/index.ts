import express from "express";
import authRoutes from "./auth";
import assetsRoutes from "./assets";
import huggingfaceRoutes from "./huggingface";
import { ApiError } from "../types/error";
import tradingviewRoutes from "./tradingview.routes";
import tokenRoutes from "./tokenRoutes";
import portfolioRoutes from "./portfolioRoutes";
import priceHistoryRoutes from "./priceHistory.routes";
import transactionHistoryRoutes from "./transactionHistoryRoutes";
import logger from "../config/logger";

const router = express.Router();

// Log all API requests before routing
router.use((req, res, next) => {
  logger.info(`API Request: ${req.method} ${req.originalUrl}`);
  next();
});

// Enable all API endpoints with proper logging
logger.info("Registering auth routes at /auth");
router.use("/auth", authRoutes);

logger.info("Registering assets routes at /assets");
router.use("/assets", assetsRoutes);

logger.info("Registering huggingface routes at /huggingface");
router.use("/huggingface", huggingfaceRoutes);

// TradingView UDF API routes
logger.info("Registering TradingView UDF routes at /udf");
router.use("/udf", tradingviewRoutes);

// Token routes
logger.info("Registering token routes at /tokens");
router.use("/tokens", tokenRoutes);

logger.info("Registering portfolio routes at /portfolio");
router.use("/portfolio", portfolioRoutes);

// Price history routes
logger.info("Registering price history routes at /price-history");
router.use("/price-history", priceHistoryRoutes);

// Transaction history routes
logger.info("Registering transaction history routes at /transactions");
router.use("/transactions", transactionHistoryRoutes);

// Add route for /models endpoint that redirects to huggingface/models
router.get("/models", (req, res) => {
  logger.info("Redirecting /models to /huggingface/models");
  res.redirect("/api/huggingface/models");
});

// Root health endpoint
router.get("/health", (_req, res) => {
  logger.info("Root health endpoint called");
  res.json({ status: "success", message: "API service is healthy" });
});

// 404 handler - should be last
router.use((req, res, next) => {
  logger.warn(`Route not found: ${req.method} ${req.originalUrl}`);
  next(new ApiError(404, "Resource not found"));
});

export default router;
