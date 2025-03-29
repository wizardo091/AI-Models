import { Router } from "express";
import tradingViewController from "../controllers/tradingview.controller";
import { rateLimiter } from "../middleware/rateLimiter";
import { validateRequest } from "../middleware/validateRequest";

const router = Router();

// Apply rate limiting to all TradingView endpoints
router.use(rateLimiter);

// UDF API endpoints
router.get("/health", tradingViewController.getHealth);

router.get("/config", tradingViewController.getConfig);

router.get(
  "/symbols",
  validateRequest({
    query: ["symbol"],
  }),
  tradingViewController.getSymbolInfo
);

router.get(
  "/history",
  validateRequest({
    query: ["from", "to", "resolution"],
  }),
  tradingViewController.getHistory
);

router.get(
  "/search",
  validateRequest({
    query: ["query"],
  }),
  tradingViewController.search
);

export default router;
