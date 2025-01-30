import express, { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ethers } from "ethers";
import User from "../../models/User";

const router = express.Router();

interface AuthRequestBody {
  walletAddress: string;
  signature?: string;
}

// Generate nonce for signing
router.post(
  "/signup",
  async (req: Request<{}, {}, AuthRequestBody>, res: Response) => {
    const { walletAddress } = req.body;

    if (!walletAddress)
      return res.status(400).json({ error: "Wallet address required" });

    let user = await User.findOne({ walletAddress });

    if (!user) {
      user = new User({ walletAddress });
      await user.save();
    }

    return res.json({ nonce: user.nonce });
  }
);

// Verify signature and log in
router.post(
  "/login",
  async (req: Request<{}, {}, AuthRequestBody>, res: Response) => {
    const { walletAddress, signature } = req.body;

    if (!walletAddress || !signature) {
      return res
        .status(400)
        .json({ error: "Wallet address and signature required" });
    }

    const user = await User.findOne({ walletAddress });

    if (!user) return res.status(401).json({ error: "User not found" });

    const message = `Sign this message to log in: ${user.nonce}`;
    let recoveredAddress: string;
    try {
      recoveredAddress = ethers.utils.verifyMessage(message, signature);
    } catch (error) {
      return res.status(400).json({ error: "Invalid signature format" });
    }

    if (recoveredAddress.toLowerCase() !== walletAddress.toLowerCase()) {
      return res.status(401).json({ error: "Invalid signature" });
    }

    // Generate JWT token
    const token = jwt.sign(
      { walletAddress },
      process.env.JWT_SECRET as string,
      { expiresIn: "1h" }
    );

    // Update nonce for next login attempt
    user.nonce = Math.floor(Math.random() * 1000000);
    await user.save();

    return res.json({ token });
  }
);

// Logout (optional, JWT-based)
router.post("/logout", (_req: Request, res: Response) => {
  return res.json({ message: "Logged out successfully" });
});

export default router;
