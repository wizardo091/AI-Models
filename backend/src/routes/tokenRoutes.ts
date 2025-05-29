import express from "express";
import {
  getAllTokens,
  getTokenHolders,
  getTokenGraduationStatus,
  getTokenAddress,
  createToken,
  updateTokenAges,
  tokenCreationWebhook,
} from "../controllers/tokenController";
import logger from "../config/logger";

const router = express.Router();

// Add health endpoint
router.get("/health", (_req, res) => {
  logger.info("Token health endpoint called");
  res.json({ status: "success", message: "Token service is healthy" });
});

router.get("/", getAllTokens);
router.get("/holders/:tokenAddress", getTokenHolders);
router.get("/graduation/:tokenAddress", getTokenGraduationStatus);
router.get("/tokenAddress/:creator/:model", getTokenAddress);

// New routes for token creation and management
router.post("/create", createToken);
router.post("/webhook/created", tokenCreationWebhook);
router.post("/update-ages", updateTokenAges);

export default router;
