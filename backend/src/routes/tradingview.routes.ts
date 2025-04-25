import { Router, Request, Response, NextFunction } from "express";
import tradingViewController from "../controllers/tradingview.controller";
import { rateLimiter } from "../middleware/rateLimiter";
import { validateRequest } from "../middleware/validateRequest";
import { debugHeaders } from "../middleware/debugHeaders";
import logger from "../config/logger";

const router = Router();

// Apply rate limiting to all TradingView endpoints
router.use(rateLimiter);

// Apply debug headers to all TradingView routes to help diagnose issues
router.use(debugHeaders);

// UDF API endpoints
router.get(
  "/health",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await tradingViewController.getHealth();
      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/config",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await tradingViewController.getConfig();
      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/symbols",
  validateRequest({
    query: ["symbol"],
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await tradingViewController.getSymbolInfo(
        req.query.symbol as string
      );
      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

// Add path parameter support for symbols
router.get(
  "/symbols/:symbol",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const symbol = req.params.symbol;
      logger.info(`Path-based symbol info request for: ${symbol}`);
      const result = await tradingViewController.getSymbolInfo(symbol);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

// Original query parameter-based history endpoint
router.get(
  "/history",
  validateRequest({
    query: ["from", "to", "resolution"],
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await tradingViewController.getHistory(req, res);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/search",
  validateRequest({
    query: ["query"],
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await tradingViewController.search(
        req.query.query as string
      );
      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

// Add path parameter support for search
router.get(
  "/search/:query",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = req.params.query;
      logger.info(`Path-based search request for: ${query}`);
      const result = await tradingViewController.search(query);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

// Admin endpoint to manually update cache for a token
router.post(
  "/update-cache/:tokenAddress",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      logger.info(`Cache update request for token: ${req.params.tokenAddress}`);
      await tradingViewController.updateCache(req, res);
      // Note: response is handled in the controller
    } catch (error) {
      next(error);
    }
  }
);

export default router;
