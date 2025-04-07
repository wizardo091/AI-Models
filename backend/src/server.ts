import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import https from "https";
import http from "http";
import fs from "fs";
import { config } from "dotenv";
import { join } from "path";
import compression from "compression";

// Load environment variables from the correct path
const envPath = path.resolve(__dirname, "../.env");
config({ path: envPath });

// Load environment variables
config();

// Debug environment variables
console.log("Environment variables:");
console.log("MONGODB_URI:", process.env.MONGODB_URI);
console.log("NODE_ENV:", process.env.NODE_ENV);
console.log("__dirname:", __dirname);
console.log("Resolved .env path:", envPath);
console.log("RPC_URL:", process.env.RPC_URL);
console.log("BASE_MAINNET_RPC_URL:", process.env.BASE_MAINNET_RPC_URL);
console.log("BASESCAN_API_KEY:", process.env.BASESCAN_API_KEY);
console.log("BONDING_CONTRACT_ADDRESS:", process.env.BONDING_CONTRACT_ADDRESS);

import router from "./routes";
import { errorHandler } from "./middleware/errorHandler";
import { requestLogger } from "./middleware/requestLogger";
import { security } from "./middleware/security";
import mongoose from "mongoose";
import logger from "./config/logger";
import helmet from "helmet";

// Import our price tracking job
import { scheduleVirtualTokenPriceTracking } from "./jobs/trackVirtualTokenPrices";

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
const PORT =
  process.env.NODE_ENV === "test" ? process.env.TEST_PORT || 5000 : 3001;

// Only trust proxy in production and when behind a reverse proxy
if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", ["loopback", "linklocal", "uniquelocal"]); // trust specific proxy types
} else {
  app.set("trust proxy", false);
}

// Middleware
app.use(security);
app.use(compression()); // Add compression middleware
app.use(
  cors({
    origin: "*", // Allow requests from all origins
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    credentials: true,
  })
);
app.use(express.json()); // Enable JSON parsing
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger); // Add request logging
app.use(helmet());

// Health check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
});

// Routes
app.use("/api", router);

// Error handling middleware should be last
app.use(errorHandler);

// Catch-all error handler for unhandled errors
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  logger.error("Unhandled error:", {
    error: {
      message: err.message,
      stack: err.stack,
    },
  });
  if (!res.headersSent) {
    res.status(500).json({
      status: "error",
      message: "Internal server error",
      stack: process.env.NODE_ENV === "development" ? err.stack : undefined,
    });
  }
});

// MongoDB connection handling
const connectDB = async () => {
  try {
    // Skip database connection in test environment - handled by test setup
    if (process.env.NODE_ENV === "test") {
      logger.info(
        "Test environment detected, skipping database connection in server.ts"
      );
      return;
    }

    const uri = process.env.MONGODB_URI;

    if (!uri) {
      logger.warn("MongoDB URI not provided, skipping database connection");
      return;
    }

    await mongoose.connect(uri);
    logger.info("MongoDB Connected", {
      environment: process.env.NODE_ENV,
      uri: uri.replace(/\/\/[^:]+:[^@]+@/, "//[REDACTED]@"), // Redact credentials from URI
    });
  } catch (err: any) {
    logger.error("MongoDB connection error:", {
      error: {
        message: err.message,
        stack: err.stack,
      },
    });
    if (process.env.NODE_ENV !== "test") {
      process.exit(1); // Only exit on DB connection failure in non-test environment
    }
  }
};

// Start server
if (process.env.NODE_ENV !== "test") {
  connectDB();

  let server;

  if (
    process.env.USE_HTTPS === "true" &&
    process.env.SSL_CERT_PATH &&
    process.env.SSL_KEY_PATH
  ) {
    // HTTPS configuration
    try {
      const projectRoot = path.resolve(__dirname, "../");
      const certPath = path.resolve(projectRoot, process.env.SSL_CERT_PATH);
      const keyPath = path.resolve(projectRoot, process.env.SSL_KEY_PATH);

      logger.info("HTTPS configuration:", {
        projectRoot,
        certPath,
        keyPath,
        certExists: fs.existsSync(certPath),
        keyExists: fs.existsSync(keyPath),
        certContent: fs.existsSync(certPath)
          ? fs.readFileSync(certPath, "utf8").substring(0, 50) + "..."
          : null,
        keyContent: fs.existsSync(keyPath)
          ? fs.readFileSync(keyPath, "utf8").substring(0, 50) + "..."
          : null,
      });

      const httpsOptions = {
        cert: fs.readFileSync(certPath),
        key: fs.readFileSync(keyPath),
      };

      server = https.createServer(httpsOptions, app);
      logger.info("Starting HTTPS server...");
    } catch (error: any) {
      logger.error("Failed to create HTTPS server:", {
        error: {
          message: error.message,
          stack: error.stack,
          code: error.code,
          syscall: error.syscall,
          path: error.path,
        },
      });
      process.exit(1);
    }
  } else {
    server = http.createServer(app);
    logger.info("Starting HTTP server...");
  }

  server.listen(PORT, () => {
    const addr = server.address();
    logger.info(`Server started`, {
      port: PORT,
      protocol: process.env.USE_HTTPS === "true" ? "HTTPS" : "HTTP",
      environment: process.env.NODE_ENV,
      nodeVersion: process.version,
      address: typeof addr === "string" ? addr : addr?.address,
      family: typeof addr === "string" ? null : addr?.family,
      url:
        process.env.USE_HTTPS === "true"
          ? `https://localhost:${PORT}`
          : `http://localhost:${PORT}`,
    });

    // Start virtual token price tracking job
    if (process.env.BONDING_CONTRACT_ADDRESS) {
      scheduleVirtualTokenPriceTracking();
      logger.info("Started virtual token price tracking job");
    } else {
      logger.warn(
        "BONDING_CONTRACT_ADDRESS not set, skipping virtual token price tracking"
      );
    }
  });

  server.on("listening", () => {
    const addr = server.address();
    logger.info("Server listening details:", {
      address: typeof addr === "string" ? addr : addr?.address,
      port: typeof addr === "string" ? null : addr?.port,
      family: typeof addr === "string" ? null : addr?.family,
    });
  });

  // Handle server errors
  server.on("error", (error) => {
    logger.error("Server error:", {
      error: {
        message: error.message,
        stack: error.stack,
      },
    });
  });

  // Handle graceful shutdown
  const gracefulShutdown = () => {
    logger.info("Received shutdown signal, closing server gracefully...");
    server.close(() => {
      logger.info("Server closed");
      process.exit(0);
    });

    // Force close after 30 seconds if graceful shutdown fails
    setTimeout(() => {
      logger.error(
        "Could not close connections in time, forcefully shutting down"
      );
      process.exit(1);
    }, 30000);
  };

  // Listen for termination signals
  process.on("SIGTERM", gracefulShutdown);
  process.on("SIGINT", gracefulShutdown);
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
export default app;
