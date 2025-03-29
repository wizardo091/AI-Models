import express from "express";
import authRoutes from "./auth";
import assetsRoutes from "./assets";
import huggingfaceRoutes from "./huggingface";
import { ApiError } from "../types/error";
import tradingviewRoutes from "./tradingview.routes";
import tokenRoutes from "./tokenRoutes";
import portfolioRoutes from "./portfolioRoutes";

const router = express.Router();

router.use("/auth", authRoutes);
router.use("/assets", assetsRoutes);
router.use("/huggingface", huggingfaceRoutes);

// TradingView UDF API routes
router.use("/udf", tradingviewRoutes);

// Token routes
router.use("/tokens", tokenRoutes);
router.use("/portfolio", portfolioRoutes);

// 404 handler - should be last
router.use((req, res, next) => {
  next(new ApiError(404, "Resource not found"));
});

export default router;
