import { Request, Response } from "express";
import logger from "../config/logger";
import schedulerService from "../services/schedulerService";
import { priceHistoryUpdateQueue } from "../jobs/priceHistoryUpdateQueue";

/**
 * Add a token to price history schedules
 */
export const addTokenToSchedule = async (req: Request, res: Response) => {
  try {
    const { tokenAddress } = req.params;
    const { resolutions, from, to } = req.body;

    if (!tokenAddress) {
      return res.status(400).json({
        status: "error",
        message: "Token address is required",
      });
    }

    // If from/to provided, do a direct update for that range
    if (from && to) {
      await priceHistoryUpdateQueue.add("update", { tokenAddress, resolutions, from, to });
      return res.status(202).json({ status: "scheduled", message: "Price history update scheduled" });
    }

    await schedulerService.scheduleToken(tokenAddress, resolutions);

    return res.status(200).json({
      status: "success",
      message: `Token ${tokenAddress} has been scheduled for price history updates`,
    });
  } catch (error) {
    logger.error(
      "Error scheduling token:",
      error instanceof Error ? error.message : String(error)
    );
    return res.status(500).json({
      status: "error",
      message: "Failed to schedule token",
      error: error instanceof Error ? error.message : String(error),
    });
  }
};

/**
 * Remove a token from price history schedules
 */
export const removeTokenFromSchedule = async (req: Request, res: Response) => {
  try {
    const { tokenAddress } = req.params;
    const { resolutions } = req.body;

    if (!tokenAddress) {
      return res.status(400).json({
        status: "error",
        message: "Token address is required",
      });
    }

    await schedulerService.unscheduleToken(tokenAddress, resolutions);

    return res.status(200).json({
      status: "success",
      message: `Token ${tokenAddress} has been removed from price history schedules`,
    });
  } catch (error) {
    logger.error(
      "Error removing token from schedules:",
      error instanceof Error ? error.message : String(error)
    );
    return res.status(500).json({
      status: "error",
      message: "Failed to remove token from schedules",
      error: error instanceof Error ? error.message : String(error),
    });
  }
};

/**
 * Get scheduled jobs for a token with pagination
 */
export const getScheduledJobs = async (req: Request, res: Response) => {
  try {
    const { tokenAddress } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    if (!tokenAddress) {
      return res.status(400).json({
        status: "error",
        message: "Token address is required",
      });
    }

    const result = await schedulerService.getScheduledJobs(
      tokenAddress,
      limit,
      skip
    );

    return res.status(200).json({
      status: "success",
      data: {
        tokenAddress,
        ...result,
        page,
        limit,
      },
    });
  } catch (error) {
    logger.error(
      "Error getting scheduled jobs:",
      error instanceof Error ? error.message : String(error)
    );
    return res.status(500).json({
      status: "error",
      message: "Failed to get scheduled jobs",
      error: error instanceof Error ? error.message : String(error),
    });
  }
};
