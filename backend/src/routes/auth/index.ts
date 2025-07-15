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

/**
 * @swagger
 * /api/auth/signup:
 *   post:
 *     summary: User signup
 *     description: Generate a nonce for wallet signature authentication
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - walletAddress
 *             properties:
 *               walletAddress:
 *                 type: string
 *                 description: The user's wallet address
 *                 example: "0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6"
 *     responses:
 *       200:
 *         description: Nonce generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 nonce:
 *                   type: string
 *                   description: The nonce to sign for authentication
 *       400:
 *         description: Invalid wallet address
 *       500:
 *         description: Internal server error
 */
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

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: User login
 *     description: Verify wallet signature and authenticate user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - walletAddress
 *               - signature
 *             properties:
 *               walletAddress:
 *                 type: string
 *                 description: The user's wallet address
 *                 example: "0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6"
 *               signature:
 *                 type: string
 *                 description: The signature of the nonce message
 *                 example: "0x..."
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 token:
 *                   type: string
 *                   description: JWT authentication token
 *       400:
 *         description: Invalid signature or missing signature
 *       401:
 *         description: User not found or invalid signature
 *       500:
 *         description: Internal server error
 */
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

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: User logout
 *     description: Logout user (JWT-based, client should discard token)
 *     tags: [Authentication]
 *     responses:
 *       200:
 *         description: Logout successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Logged out successfully"
 */
router.post("/logout", (_req: Request, res: Response) => {
  res.json({ message: "Logged out successfully" });
});

export default router;
