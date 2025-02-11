import { Request, Response, NextFunction } from 'express';
import { ethers } from 'ethers';
import jwt from 'jsonwebtoken';
import User, { IUser } from '../models/user.model';
import { ApiError } from '../types/error';
import crypto from 'crypto';
import { verifySignature } from '../utils/crypto';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const JWT_EXPIRES_IN = '1h';

export const generateToken = (user: IUser): string => {
  if (!user.walletAddress) {
    throw new ApiError(400, 'User wallet address is required for token generation');
  }
  return jwt.sign(
    { walletAddress: user.walletAddress },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
};

export const generateNonce = (): string => {
  return crypto.randomBytes(32).toString('hex');
};

export const getNonce = async (req: Request, res: Response): Promise<void> => {
  try {
    const { walletAddress } = req.params;
    
    let user = await User.findOne({ walletAddress: walletAddress.toLowerCase() }).exec();
    
    if (!user) {
      user = await User.create({
        walletAddress: walletAddress.toLowerCase(),
        nonce: crypto.randomBytes(32).toString('hex')
      });
    } else {
      await user.updateNonce();
    }
    
    res.json({ nonce: user.nonce });
  } catch (error) {
    console.error('Error in getNonce:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const verifyAuth = async (req: Request, res: Response): Promise<void> => {
  try {
    const { walletAddress, signature } = req.body;
    
    const user = await User.findOne({ walletAddress: walletAddress.toLowerCase() }).exec();
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const isValid = verifySignature(user.nonce, signature, walletAddress);
    if (!isValid) {
      res.status(401).json({ error: 'Invalid signature' });
      return;
    }

    await user.updateNonce();
    
    res.json({ 
      authenticated: true,
      message: 'Successfully authenticated'
    });
  } catch (error) {
    console.error('Error in verifyAuth:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const validateToken = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      throw new ApiError(401, 'No token provided');
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      throw new ApiError(401, 'No token provided');
    }

    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { walletAddress: string };
      const user = await User.findOne({ walletAddress: decoded.walletAddress.toLowerCase() });
      
      if (!user) {
        throw new ApiError(404, 'User not found');
      }

      (req as any).user = user;
      next();
    } catch (error) {
      throw new ApiError(401, 'Invalid token');
    }
  } catch (error) {
    next(error);
  }
}; 