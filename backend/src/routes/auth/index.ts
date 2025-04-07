import express, { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { ethers } from "ethers";
import User from "../../models/User";
import { ApiError } from '../../types/error';
import { validateWalletAddress } from '../../middleware/validators/wallet.validator';
import { validate } from '../../middleware/validators/validate';
import logger from "../../config/logger";

const router = express.Router();

interface AuthRequestBody {
  walletAddress: string;
  signature?: string;
}

// Add health endpoint
router.get("/health", (_req: Request, res: Response) => {
  logger.info("Auth health endpoint called");
  res.json({ status: "success", message: "Auth service is healthy" });
});

// Add status endpoint for health checks
router.get("/status", (_req: Request, res: Response) => {
  logger.info("Auth status endpoint called");
  res.json({ status: "success", authenticated: false, message: "Authentication service is operational" });
});

// Generate nonce for signing
router.post(
  "/signup",
  validateWalletAddress(),
  validate,
  async (req: Request<{}, {}, AuthRequestBody>, res: Response, next: NextFunction) => {
    const { walletAddress } = req.body;

    try {
      let user = await User.findOne({ walletAddress });

      if (!user) {
        user = new User({ walletAddress });
        await user.save();
      }

      res.json({ nonce: user.nonce });
    } catch (error) {
      next(new ApiError(500, "Failed to process signup"));
    }
  }
);

// Verify signature and log in
router.post(
  "/login",
  [validateWalletAddress(), validate],
  async (req: Request<{}, {}, AuthRequestBody>, res: Response, next: NextFunction) => {
    try {
      const { walletAddress, signature } = req.body;

      if (!signature) {
        throw new ApiError(400, "Signature required");
      }

      const user = await User.findOne({ walletAddress });
      if (!user) {
        throw new ApiError(401, "User not found");
      }

      const message = `Sign this message to log in: ${user.nonce}`;
      
      let recoveredAddress: string;
      try {
        recoveredAddress = ethers.utils.verifyMessage(message, signature);
      } catch {
        throw new ApiError(400, "Invalid signature format");
      }

      if (recoveredAddress.toLowerCase() !== walletAddress.toLowerCase()) {
        throw new ApiError(401, "Invalid signature");
      }

      const token = jwt.sign(
        { walletAddress },
        process.env.JWT_SECRET as string,
        { expiresIn: "1h" }
      );

      user.nonce = Math.floor(Math.random() * 1000000);
      await user.save();

      res.json({ token });
    } catch (error) {
      if (error instanceof ApiError) {
        next(error);
        return;
      }
      next(new ApiError(500, "Login failed"));
    }
  }
);

// Logout (optional, JWT-based)
router.post("/logout", (_req: Request, res: Response) => {
  res.json({ message: "Logged out successfully" });
});

export default router;
