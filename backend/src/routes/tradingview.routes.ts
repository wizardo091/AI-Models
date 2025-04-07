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
router.get("/health", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await tradingViewController.getHealth();
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.get("/config", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await tradingViewController.getConfig();
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.get(
  "/symbols",
  validateRequest({
    query: ["symbol"],
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await tradingViewController.getSymbolInfo(req.query.symbol as string);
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
      // Log the query parameters for debugging
      logger.info(`Query-based history request:`, {
        from: req.query.from,
        to: req.query.to,
        resolution: req.query.resolution,
        symbol: req.query.symbol,
        rawQuery: req.url
      });

      const result = await tradingViewController.getHistory(
        req.query.from as string,
        req.query.to as string,
        req.query.resolution as string,
        req.query.symbol as string // Add symbol parameter
      );
      
      if (!res.headersSent) {
        res.json(result);
      }
    } catch (error) {
      if (!res.headersSent) {
        next(error);
      }
    }
  }
);

// Add path parameter support for history
// Format: /history/:symbol/:resolution/:from/:to
router.get(
  "/history/:symbol/:resolution/:from/:to",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { symbol, resolution, from, to } = req.params;
      
      // Log the path parameters for debugging
      logger.info(`Path-based history request:`, {
        symbol,
        resolution,
        from,
        to,
        rawPath: req.url
      });

      const result = await tradingViewController.getHistory(
        from,
        to,
        resolution,
        symbol
      );
      
      if (!res.headersSent) {
        res.json(result);
      }
    } catch (error) {
      if (!res.headersSent) {
        next(error);
      }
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
      const result = await tradingViewController.search(req.query.query as string);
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

export default router;
