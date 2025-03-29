import express from "express";
import authRoutes from "./auth";
import assetsRoutes from "./assets";
import huggingfaceRoutes from "./huggingface";
import { ApiError } from "../types/error";
import tradingviewRoutes from "./tradingview.routes";
import tokenRoutes from "./tokenRoutes";
import portfolioRoutes from "./portfolioRoutes";

const router = express.Router();

// Enable all API endpoints with proper logging
console.log("Registering auth routes at /auth");
router.use("/auth", authRoutes);

console.log("Registering assets routes at /assets");
router.use("/assets", assetsRoutes);

console.log("Registering huggingface routes at /huggingface");
router.use("/huggingface", huggingfaceRoutes);

// TradingView UDF API routes
console.log("Registering TradingView UDF routes at /udf");
router.use("/udf", tradingviewRoutes);

// Token routes
console.log("Registering token routes at /tokens");
router.use("/tokens", tokenRoutes);

console.log("Registering portfolio routes at /portfolio");
router.use("/portfolio", portfolioRoutes);

// 404 handler - should be last
router.use((req, res, next) => {
  console.log(`Route not found: ${req.method} ${req.originalUrl}`);
  next(new ApiError(404, "Resource not found"));
});

export default router;
