import express from "express";
import {
  addTokenToSchedule,
  removeTokenFromSchedule,
  getScheduledJobs,
} from "../controllers/priceHistory.controller";

const router = express.Router();

/**
 * @route   POST /api/price-history/schedule/:tokenAddress
 * @desc    Schedule a token for price history updates
 * @access  Public
 */
router.post("/schedule/:tokenAddress", addTokenToSchedule);

/**
 * @route   DELETE /api/price-history/schedule/:tokenAddress
 * @desc    Remove a token from price history schedules
 * @access  Public
 */
router.delete("/schedule/:tokenAddress", removeTokenFromSchedule);

/**
 * @route   GET /api/price-history/schedule/:tokenAddress
 * @desc    Get scheduled jobs for a token
 * @access  Public
 */
router.get("/schedule/:tokenAddress", getScheduledJobs);

export default router;
