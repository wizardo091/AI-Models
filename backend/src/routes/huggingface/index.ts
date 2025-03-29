import express from 'express';
import hfController from "../../controllers/huggingface/model.controller";
import logger from "../../config/logger";

const router = express.Router();

// Log all requests to this router
router.use((req, res, next) => {
  logger.info(`Huggingface API Request: ${req.method} ${req.originalUrl}`);
  next();
});

// Set up both model_data and models endpoints to use the same controller
router.get("/model_data", hfController.fetchModelData);
router.get("/models", hfController.fetchModelData);

export default router;