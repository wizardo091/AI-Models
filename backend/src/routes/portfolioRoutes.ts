import express from "express";
import getPortfolio from "../controllers/portfolioController";

const router = express.Router();

// Debug route to verify the router is working
router.get("/", (req, res) => {
  res.status(200).json({ message: "Portfolio router is working" });
});

// Original route
router.get("/getHolding", getPortfolio);

export default router;
