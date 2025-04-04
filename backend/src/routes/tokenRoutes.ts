import express from "express";
import {
  getAllTokens,
  getTokenHolders,
  getTokenGraduationStatus,
} from "../controllers/tokenController";

const router = express.Router();

router.get("/", getAllTokens);
router.get("/holders/:tokenAddress", getTokenHolders);
router.get("/graduation/:tokenAddress", getTokenGraduationStatus);

export default router;
