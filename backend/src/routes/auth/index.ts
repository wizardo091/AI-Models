import express, { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { ethers } from "ethers";
import User from "../../models/User";
import { ApiError } from '../../types/error';

const router = express.Router();

interface AuthRequestBody {
  walletAddress: string;
  signature?: string;
}

// Generate nonce for signing
router.post(
  "/signup",
  async (req: Request<{}, {}, AuthRequestBody>, res: Response, next: NextFunction) => {
    const { walletAddress } = req.body;

    if (!walletAddress) {
      return next(new ApiError(400, "Wallet address required"));
    }

    try {
      let user = await User.findOne({ walletAddress });

      if (!user) {
        user = new User({ walletAddress });
        await user.save();
      }

      return res.json({ nonce: user.nonce });
    } catch (error) {
      next(new ApiError(500, "Failed to process signup"));
    }
  }
);

// Verify signature and log in
router.post(
  "/login",
  async (req: Request<{}, {}, AuthRequestBody>, res: Response, next: NextFunction) => {
    try {
      const { walletAddress, signature } = req.body;

      if (!walletAddress || !signature) {
        throw new ApiError(400, "Wallet address and signature required");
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
        // Explicitly catch signature verification errors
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

      return res.json({ token });
    } catch (error) {
      // Don't wrap ApiErrors in another error
      if (error instanceof ApiError) {
        return next(error);
      }
      // Only wrap unknown errors as 500
      next(new ApiError(500, "Login failed"));
    }
  }
);

// Logout (optional, JWT-based)
router.post("/logout", (_req: Request, res: Response) => {
  return res.json({ message: "Logged out successfully" });
});

export default router;
