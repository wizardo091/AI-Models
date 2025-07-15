import express from 'express';
import hfController from "../../controllers/huggingface/model.controller";
import logger from "../../config/logger";
import rateLimit from 'express-rate-limit';

const router = express.Router();

// Log all requests to this router
router.use((req, res, next) => {
    logger.info(`Huggingface API Request: ${req.method} ${req.originalUrl}`);
    next();
});

// Add health endpoint
router.get("/health", (_req, res) => {
    logger.info("Huggingface health endpoint called");
    res.json({ status: "success", message: "Huggingface service is healthy" });
});

// Configure rate limiting
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP, please try again later.',
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

// Apply rate limiting to all routes
router.use(apiLimiter);

/**
 * @swagger
 * /api/huggingface/model_data:
 *   get:
 *     summary: Get HuggingFace model data
 *     description: Fetch model information from HuggingFace API
 *     tags: [HuggingFace]
 *     parameters:
 *       - in: query
 *         name: model_id
 *         schema:
 *           type: string
 *         description: The HuggingFace model ID
 *         example: "gpt2"
 *     responses:
 *       200:
 *         description: Model data retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 author:
 *                   type: string
 *                 downloads:
 *                   type: number
 *                 likes:
 *                   type: number
 *                 pipeline_tag:
 *                   type: string
 *                 lastModified:
 *                   type: string
 *       400:
 *         description: Invalid model ID
 *       404:
 *         description: Model not found
 *       429:
 *         description: Rate limit exceeded
 *       500:
 *         description: Internal server error
 */
router.get("/model_data", hfController.fetchModelData);

/**
 * @swagger
 * /api/huggingface/models:
 *   get:
 *     summary: Get HuggingFace models (alias)
 *     description: Alias for /model_data endpoint - fetch model information from HuggingFace API
 *     tags: [HuggingFace]
 *     parameters:
 *       - in: query
 *         name: model_id
 *         schema:
 *           type: string
 *         description: The HuggingFace model ID
 *         example: "gpt2"
 *     responses:
 *       200:
 *         description: Model data retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 author:
 *                   type: string
 *                 downloads:
 *                   type: number
 *                 likes:
 *                   type: number
 *                 pipeline_tag:
 *                   type: string
 *                 lastModified:
 *                   type: string
 *       400:
 *         description: Invalid model ID
 *       404:
 *         description: Model not found
 *       429:
 *         description: Rate limit exceeded
 *       500:
 *         description: Internal server error
 */
router.get("/models", hfController.fetchModelData);

export default router;