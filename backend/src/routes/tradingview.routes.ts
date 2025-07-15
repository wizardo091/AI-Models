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

/**
 * @swagger
 * /api/tradingview/health:
 *   get:
 *     summary: TradingView service health check
 *     description: Check the health status of the TradingView integration service
 *     tags: [TradingView]
 *     responses:
 *       200:
 *         description: Service is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "ok"
 *       500:
 *         description: Service is unhealthy
 */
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

/**
 * @swagger
 * /api/tradingview/config:
 *   get:
 *     summary: Get TradingView configuration
 *     description: Retrieve the TradingView chart configuration for the platform
 *     tags: [TradingView]
 *     responses:
 *       200:
 *         description: Configuration retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 supported_resolutions:
 *                   type: array
 *                   items:
 *                     type: string
 *                   example: ["1", "5", "15", "30", "60", "1D", "1W", "1M"]
 *                 exchanges:
 *                   type: array
 *                   items:
 *                     type: object
 *       500:
 *         description: Internal server error
 */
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

/**
 * @swagger
 * /api/tradingview/symbols:
 *   get:
 *     summary: Get symbol information
 *     description: Retrieve information about a specific trading symbol
 *     tags: [TradingView]
 *     parameters:
 *       - in: query
 *         name: symbol
 *         required: true
 *         schema:
 *           type: string
 *         description: The trading symbol to get information for
 *     responses:
 *       200:
 *         description: Symbol information retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 name:
 *                   type: string
 *                 ticker:
 *                   type: string
 *                 description:
 *                   type: string
 *                 type:
 *                   type: string
 *       400:
 *         description: Invalid symbol
 *       500:
 *         description: Internal server error
 */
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

/**
 * @swagger
 * /api/tradingview/symbols/{symbol}:
 *   get:
 *     summary: Get symbol information by path
 *     description: Retrieve information about a specific trading symbol using path parameter
 *     tags: [TradingView]
 *     parameters:
 *       - in: path
 *         name: symbol
 *         required: true
 *         schema:
 *           type: string
 *         description: The trading symbol to get information for
 *     responses:
 *       200:
 *         description: Symbol information retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 name:
 *                   type: string
 *                 ticker:
 *                   type: string
 *                 description:
 *                   type: string
 *                 type:
 *                   type: string
 *       400:
 *         description: Invalid symbol
 *       500:
 *         description: Internal server error
 */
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

/**
 * @swagger
 * /api/tradingview/history:
 *   get:
 *     summary: Get price history data
 *     description: Retrieve historical price data for a symbol
 *     tags: [TradingView]
 *     parameters:
 *       - in: query
 *         name: from
 *         required: true
 *         schema:
 *           type: integer
 *         description: Start timestamp in seconds
 *       - in: query
 *         name: to
 *         required: true
 *         schema:
 *           type: integer
 *         description: End timestamp in seconds
 *       - in: query
 *         name: resolution
 *         required: true
 *         schema:
 *           type: string
 *         description: Time resolution (1, 5, 15, 30, 60, 1D, 1W, 1M)
 *     responses:
 *       200:
 *         description: Price history retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 s:
 *                   type: string
 *                   description: Status (ok, no_data, error)
 *                 t:
 *                   type: array
 *                   items:
 *                     type: integer
 *                   description: Timestamps
 *                 o:
 *                   type: array
 *                   items:
 *                     type: number
 *                   description: Open prices
 *                 h:
 *                   type: array
 *                   items:
 *                     type: number
 *                   description: High prices
 *                 l:
 *                   type: array
 *                   items:
 *                     type: number
 *                   description: Low prices
 *                 c:
 *                   type: array
 *                   items:
 *                     type: number
 *                   description: Close prices
 *                 v:
 *                   type: array
 *                   items:
 *                     type: number
 *                   description: Volumes
 *       400:
 *         description: Invalid parameters
 *       500:
 *         description: Internal server error
 */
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

/**
 * @swagger
 * /api/tradingview/search:
 *   get:
 *     summary: Search for symbols
 *     description: Search for trading symbols by query
 *     tags: [TradingView]
 *     parameters:
 *       - in: query
 *         name: query
 *         required: true
 *         schema:
 *           type: string
 *         description: Search query for symbols
 *     responses:
 *       200:
 *         description: Search results retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   symbol:
 *                     type: string
 *                   full_name:
 *                     type: string
 *                   description:
 *                     type: string
 *                   exchange:
 *                     type: string
 *                   ticker:
 *                     type: string
 *       400:
 *         description: Invalid query
 *       500:
 *         description: Internal server error
 */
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

/**
 * @swagger
 * /api/tradingview/search/{query}:
 *   get:
 *     summary: Search for symbols by path
 *     description: Search for trading symbols using path parameter
 *     tags: [TradingView]
 *     parameters:
 *       - in: path
 *         name: query
 *         required: true
 *         schema:
 *           type: string
 *         description: Search query for symbols
 *     responses:
 *       200:
 *         description: Search results retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   symbol:
 *                     type: string
 *                   full_name:
 *                     type: string
 *                   description:
 *                     type: string
 *                   exchange:
 *                     type: string
 *                   ticker:
 *                     type: string
 *       400:
 *         description: Invalid query
 *       500:
 *         description: Internal server error
 */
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

/**
 * @swagger
 * /api/tradingview/update-cache/{tokenAddress}:
 *   post:
 *     summary: Update cache for a token
 *     description: Manually update the cache for a specific token (admin endpoint)
 *     tags: [TradingView]
 *     parameters:
 *       - in: path
 *         name: tokenAddress
 *         required: true
 *         schema:
 *           type: string
 *         description: The token contract address to update cache for
 *     responses:
 *       200:
 *         description: Cache updated successfully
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
