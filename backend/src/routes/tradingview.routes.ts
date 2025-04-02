import { Router, Request, Response, NextFunction } from "express";
import tradingViewController from "../controllers/tradingview.controller";
import { rateLimiter } from "../middleware/rateLimiter";
import { validateRequest } from "../middleware/validateRequest";

const router = Router();

// Apply rate limiting to all TradingView endpoints
router.use(rateLimiter);

// UDF API endpoints
router.get("/health", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await tradingViewController.getHealth(req, res);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.get("/config", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await tradingViewController.getConfig(req, res);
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
      const result = await tradingViewController.getSymbolInfo(req, res);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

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
      const result = await tradingViewController.search(req, res);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

export default router;
