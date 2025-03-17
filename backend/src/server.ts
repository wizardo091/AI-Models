import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import timeout from "connect-timeout";

// Add type declaration for the timedout property
declare global {
  namespace Express {
    interface Request {
      timedout: boolean;
    }
  }
}

// Load environment variables with explicit path
// The __dirname in the compiled code is D:\paca-models\backend\dist\backend\src
// We need to go up 3 levels to reach D:\paca-models\backend
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

// Log environment variables for debugging
console.log('Environment variables:');
console.log('MONGO_URI:', process.env.MONGO_URI);
console.log('NODE_ENV:', process.env.NODE_ENV);
console.log('__dirname:', __dirname);
console.log('Resolved .env path:', path.resolve(__dirname, '../../../.env'));

import router from "./routes";
import { errorHandler } from './middleware/errorHandler';
import { requestLogger } from './middleware/requestLogger';
import { security } from './middleware/security';
import mongoose from 'mongoose';
import logger from './config/logger';
import helmet from "helmet";

// import Moralis from "moralis";
// import { init, update } from './utils/estimate';
// import archimedesService from "./services/hercleus/archimedes.service";
// import lifiService from "./services/lifiswap.service";

// import hercluesStrategyService from "./services/hercleus/strategy.service";
// import hercluesVaultService from "./services/hercleus/vault.service";
// import hercluesControllerService from "./services/hercleus/controller.service";

// import theseusStrategyService from "./services/theseus/strategy.service";
// import theseusVaultService from "./services/theseus/vault.service";

// import { ARBITRUM, FANTOM, POLYGON } from './constants/chains';
// import { TheseusTokenData, hercleusTokenData } from './constants/contract';

const app = express();
const PORT = process.env.NODE_ENV === 'test' ? (process.env.TEST_PORT || 5000) : 3001;

// Set global timeout for all requests - 30 seconds
app.use(timeout('30s'));
app.use((req, res, next) => {
  if (!req.timedout) next();
});

// Middleware
app.use(security);
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? ['https://your-production-domain.com', 'http://ec2-51-20-108-61.eu-north-1.compute.amazonaws.com:3000'] 
    : ['http://localhost:3000', 'http://localhost:3001'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));
app.use(express.json()); // Enable JSON parsing
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger); // Add request logging
app.use(helmet());

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use("/api", router);
app.use(errorHandler);

// MongoDB connection handling
const connectDB = async () => {
  try {
    // Skip database connection in test environment - handled by test setup
    if (process.env.NODE_ENV === 'test') {
      logger.info('Test environment detected, skipping database connection in server.ts');
      return;
    }

    const uri = process.env.MONGO_URI;

    if (!uri) {
      logger.warn('MongoDB URI not provided, skipping database connection');
      return;
    }

    await mongoose.connect(uri);
    logger.info('MongoDB Connected', {
      environment: process.env.NODE_ENV,
      uri: uri.replace(/\/\/[^:]+:[^@]+@/, '//[REDACTED]@') // Redact credentials from URI
    });
  } catch (err: any) {
    logger.error('MongoDB connection error:', {
      error: {
        message: err.message,
        stack: err.stack
      }
    });
    if (process.env.NODE_ENV !== 'test') {
      process.exit(1); // Only exit on DB connection failure in non-test environment
    }
  }
};

// Start server
if (process.env.NODE_ENV !== 'test') {
  connectDB();
  const server = app.listen(PORT, () => {
    logger.info(`Server started`, {
      port: PORT,
      environment: process.env.NODE_ENV,
      nodeVersion: process.version
    });
  });

  // Set server timeout to 60 seconds
  server.timeout = 60000;

  // Handle server errors
  server.on('error', (error) => {
    logger.error('Server error:', {
      error: {
        message: error.message,
        stack: error.stack
      }
    });
  });

  // Handle graceful shutdown
  const gracefulShutdown = () => {
    logger.info('Received shutdown signal, closing server gracefully...');
    server.close(() => {
      logger.info('Server closed');
      process.exit(0);
    });

    // Force close after 30 seconds if graceful shutdown fails
    setTimeout(() => {
      logger.error('Could not close connections in time, forcefully shutting down');
      process.exit(1);
    }, 30000);
  };

  // Listen for termination signals
  process.on('SIGTERM', gracefulShutdown);
  process.on('SIGINT', gracefulShutdown);
}

// archimedesService.archimedes();
// archimedesService.sendRequests();
// init();
// setInterval(async () => {
//   await update();
// }, INTERVAL_PERIOD)

///////////////////////////////////////// Hercleus Functions /////////////////////////////////////////

// hercluesControllerService.updateHercleus();
// hercluesControllerService.settleHercleus();
// hercluesStrategyService.rebalance([POLYGON]);
// hercluesStrategyService.claimAllRewards();
// hercluesStrategyService.swapAllRewards();

// lifiService.hercleusLifiSwap(ARBITRUM, FANTOM, hercleusTokenData[ARBITRUM]["USDC.e"].address, hercleusTokenData[FANTOM].USDC.address, BigInt(10000));
// hercluesVaultService.claimReward(ARBITRUM);
// hercluesVaultService.swapReward(ARBITRUM, 1);
// hercluesVaultService.unstakeAsset(ARBITRUM, hercleusTokenData[ARBITRUM]["USDC.e"].address, BigInt(10000));

///////////////////////////////////////// Theseus  Functions /////////////////////////////////////////

// theseusStrategyService.stakeToken(1, 1, TheseusTokenData[ARBITRUM].WBTC.address, BigInt(10000));
// theseusStrategyService.stakeTokens(1, 1, [TheseusTokenData[ARBITRUM].WBTC.address, TheseusTokenData[ARBITRUM].USDC.address], [BigInt(10000), BigInt(10000)]);
// theseusStrategyService.unstakeTokens(1, 1, BigInt(10000));
// theseusVaultService.withdrawProtocolFee(TheseusTokenData[ARBITRUM].USDC.address);

// lifiService.theseusLifiSwap(TheseusTokenData[ARBITRUM].SOL.address, TheseusTokenData[ARBITRUM].USDC.address, BigInt(100000));
// theseusVaultService.swapAsset(TheseusTokenData[ARBITRUM].SOL.address, TheseusTokenData[ARBITRUM].USDC.address, BigInt(100000));

// Export for testing
export { app, connectDB };
