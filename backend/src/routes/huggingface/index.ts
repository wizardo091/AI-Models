import express from 'express';
import hfController from "../../controllers/huggingface/model.controller";
import logger from "../../config/logger";
import rateLimit from 'express-rate-limit';

const router = express.Router();

// Configure rate limiting
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP, please try again later.',
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

// Log all requests to this router
router.use((req, res, next) => {
    logger.info(`Huggingface API Request: ${req.method} ${req.originalUrl}`);
    next();
});

// Apply rate limiting to all routes
router.use(apiLimiter);

// Set up both model_data and models endpoints to use the same controller
router.get("/model_data", hfController.fetchModelData);
router.get("/models", hfController.fetchModelData);

export default router;