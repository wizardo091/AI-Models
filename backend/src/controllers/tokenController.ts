import { Request, Response } from 'express';
import tokenService from '../services/tokenService';

export const getAllTokens = async (req: Request, res: Response) => {
  try {
    const tokens = await tokenService.getAllTokens();
    res.json(tokens);
  } catch (error) {
    console.error('Error fetching tokens:', error);
    res.status(500).json({ error: 'Failed to fetch tokens' });
  }
}; 