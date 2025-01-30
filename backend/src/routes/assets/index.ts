import express, { Request, Response } from "express";
import Token from "../../models/Token";

const router = express.Router();

// Get all assets with pagination
router.get("/", async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const assets = await Token.find()
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    res.json({ assets });
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

// Get details of a specific asset
router.get("/:id", async (req: Request, res: Response) => {
  try {
    const asset = await Token.findOne({ id: Number(req.params.id) });
    if (!asset) return res.status(404).json({ error: "Asset not found" });

    res.json(asset);
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

// Upload a new asset
router.post("/", async (req: Request, res: Response) => {
  try {
    const newToken = new Token(req.body);
    await newToken.save();
    res.status(201).json(newToken);
  } catch (error) {
    res.status(400).json({ error: "Invalid asset data" });
  }
});

// Update an asset's metadata
router.put("/:id", async (req: Request, res: Response) => {
  try {
    const updatedAsset = await Token.findOneAndUpdate(
      { id: Number(req.params.id) },
      req.body,
      { new: true }
    );

    if (!updatedAsset)
      return res.status(404).json({ error: "Asset not found" });

    res.json(updatedAsset);
  } catch (error) {
    res.status(400).json({ error: "Invalid update data" });
  }
});

// Delete an asset (if needed)
router.delete("/:id", async (req: Request, res: Response) => {
  try {
    const deletedAsset = await Token.findOneAndDelete({
      id: Number(req.params.id),
    });

    if (!deletedAsset)
      return res.status(404).json({ error: "Asset not found" });

    res.json({ message: "Asset deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
