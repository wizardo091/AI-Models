import express from "express";
import { getAllTokens, getTokenHolders } from "../controllers/tokenController";

const router = express.Router();

router.get("/", getAllTokens);
router.get("/holders/:tokenAddress", getTokenHolders);

export default router;
