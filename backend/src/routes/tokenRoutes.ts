import express from 'express';
import { getAllTokens } from '../controllers/tokenController';

const router = express.Router();

router.get('/', getAllTokens);

export default router; 