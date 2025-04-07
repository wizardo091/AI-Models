import express, { Request, Response, NextFunction } from "express";
import Token from "../../models/Token";
import { param, query } from 'express-validator';
import { ApiError } from '../../types/error';
import logger from "../../config/logger";

const router = express.Router();

// Add health endpoint
router.get("/health", (_req: Request, res: Response) => {
  logger.info("Assets health endpoint called");
  res.json({ status: "success", message: "Assets service is healthy" });
});

// Get all assets with pagination
router.get("/", [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
], async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const assets = await Token.find()
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    res.json({ assets });
  } catch (error) {
    next(new ApiError(500, "Failed to fetch assets"));
  }
});

// Get details of a specific asset
router.get("/:id", [
  param('id').isInt().notEmpty(),
], async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    
    // Handle invalid number format
    if (isNaN(id)) {
      throw new ApiError(400, "Invalid ID format");
    }

    const asset = await Token.findOne({ id });
    
    // Explicitly handle not found case
    if (!asset) {
      throw new ApiError(404, "Asset not found");
    }

    res.json(asset);
  } catch (error) {
    // Don't wrap ApiErrors in another error
    if (error instanceof ApiError) {
      next(error);
      return;
    }
    // Only wrap unknown errors as 500
    next(new ApiError(500, "Server error"));
  }
});

// Upload a new asset
router.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const newToken = new Token(req.body);
    await newToken.save();
    res.status(201).json(newToken);
  } catch (error) {
    next(new ApiError(400, "Invalid asset data"));
  }
});

// Update an asset's metadata
router.put("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const updatedAsset = await Token.findOneAndUpdate(
      { id: Number(req.params.id) },
      req.body,
      { new: true }
    );

    if (!updatedAsset) {
      throw new ApiError(404, "Asset not found");
    }

    res.json(updatedAsset);
  } catch (error) {
    if (error instanceof ApiError) {
      next(error);
      return;
    }
    next(new ApiError(400, "Invalid update data"));
  }
});

// Delete an asset (if needed)
router.delete("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const deletedAsset = await Token.findOneAndDelete({
      id: Number(req.params.id),
    });

    if (!deletedAsset) {
      throw new ApiError(404, "Asset not found");
    }

    res.json({ message: "Asset deleted successfully" });
  } catch (error) {
    next(new ApiError(500, "Failed to delete asset"));
  }
});

export default router;
