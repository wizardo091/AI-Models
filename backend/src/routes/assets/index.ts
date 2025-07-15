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

/**
 * @swagger
 * /api/assets:
 *   get:
 *     summary: Get all assets
 *     description: Retrieve a paginated list of all assets
 *     tags: [Assets]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *         description: Number of assets per page
 *     responses:
 *       200:
 *         description: Assets retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 assets:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: number
 *                       name:
 *                         type: string
 *                       symbol:
 *                         type: string
 *                       contractAddress:
 *                         type: string
 *       500:
 *         description: Internal server error
 */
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

/**
 * @swagger
 * /api/assets/{id}:
 *   get:
 *     summary: Get asset by ID
 *     description: Retrieve details of a specific asset by its ID
 *     tags: [Assets]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: The asset ID
 *     responses:
 *       200:
 *         description: Asset retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: number
 *                 name:
 *                   type: string
 *                 symbol:
 *                   type: string
 *                 contractAddress:
 *                   type: string
 *       400:
 *         description: Invalid ID format
 *       404:
 *         description: Asset not found
 *       500:
 *         description: Internal server error
 */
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

/**
 * @swagger
 * /api/assets:
 *   post:
 *     summary: Create a new asset
 *     description: Upload a new asset to the system
 *     tags: [Assets]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - symbol
 *               - contractAddress
 *             properties:
 *               name:
 *                 type: string
 *                 description: Asset name
 *               symbol:
 *                 type: string
 *                 description: Asset symbol
 *               contractAddress:
 *                 type: string
 *                 description: Smart contract address
 *     responses:
 *       201:
 *         description: Asset created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: number
 *                 name:
 *                   type: string
 *                 symbol:
 *                   type: string
 *                 contractAddress:
 *                   type: string
 *       400:
 *         description: Invalid asset data
 *       500:
 *         description: Internal server error
 */
router.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const newToken = new Token(req.body);
    await newToken.save();
    res.status(201).json(newToken);
  } catch (error) {
    next(new ApiError(400, "Invalid asset data"));
  }
});

/**
 * @swagger
 * /api/assets/{id}:
 *   put:
 *     summary: Update asset metadata
 *     description: Update the metadata of an existing asset
 *     tags: [Assets]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: The asset ID to update
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 description: Updated asset name
 *               symbol:
 *                 type: string
 *                 description: Updated asset symbol
 *               contractAddress:
 *                 type: string
 *                 description: Updated contract address
 *     responses:
 *       200:
 *         description: Asset updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: number
 *                 name:
 *                   type: string
 *                 symbol:
 *                   type: string
 *                 contractAddress:
 *                   type: string
 *       400:
 *         description: Invalid update data
 *       404:
 *         description: Asset not found
 *       500:
 *         description: Internal server error
 */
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

/**
 * @swagger
 * /api/assets/{id}:
 *   delete:
 *     summary: Delete an asset
 *     description: Remove an asset from the system
 *     tags: [Assets]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: The asset ID to delete
 *     responses:
 *       200:
 *         description: Asset deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Asset deleted successfully"
 *       404:
 *         description: Asset not found
 *       500:
 *         description: Internal server error
 */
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
