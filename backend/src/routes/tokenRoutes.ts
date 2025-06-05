import express from "express";
import {
  getAllTokens,
  getTokenHolders,
  getTokenGraduationStatus,
  getTokenDetails,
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
router.get("/tokenDetails/:creator/:model", getTokenDetails);

export default router;
