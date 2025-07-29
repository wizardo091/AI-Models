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
import swaggerUi from "swagger-ui-express";
import { specs } from "./config/swagger";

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
console.log("BASESCAN_API_KEY:", process.env.BASESCAN_API_KEY);
console.log("BONDING_CONTRACT_ADDRESS:", process.env.BONDING_CONTRACT_ADDRESS);
console.log("FFACTORY_CONTRACT_ADDRESS", process.env.FFACTORY_CONTRACT_ADDRESS);
console.log("FROUTER_CONTRACT_ADDRESS", process.env.FROUTER_CONTRACT_ADDRESS);
console.log("PACA_CONTRACT_ADDRESS", process.env.PACA_CONTRACT_ADDRESS);

import router from "./routes";
import { errorHandler } from "./middleware/errorHandler";
import { requestLogger } from "./middleware/requestLogger";
import { security } from "./middleware/security";
import mongoose from "mongoose";
import logger from "./config/logger";
import helmet from "helmet";

// Import our price tracking job
import { scheduleVirtualTokenPriceTracking } from "./jobs/trackVirtualTokenPrices";
// Import our price history scheduler initializer
import { initializePriceHistoryScheduler } from "./jobs/initScheduler";
// Import memory monitoring
import { monitorMemory, startMemoryMonitoring } from "./utils/memoryMonitor";
import { preloadAllPriceHistory } from "./jobs/preloadPriceHistory";
import { startHourlyPriceHistoryUpdate } from "./jobs/hourlyPriceHistoryUpdate";
// Import the token holders update job to start cron and initial run
import "./jobs/updateTokenHolders";

// Add memory check at startup
monitorMemory("Server startup");

// Configure Node.js to handle memory-related issues better
if (process.env.NODE_ENV === "production") {
  // Increase Node.js memory limit if needed
  // Note: This requires adding --max-old-space-size=4096 to Node.js startup command
  logger.info(
    `Node.js memory limits: ${process.env.NODE_OPTIONS || "default"}`
  );
}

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
app.use(express.json({ limit: "1mb" })); // Limit payload size to 1MB
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(requestLogger); // Add request logging
app.use(helmet());

// Health check endpoint with memory info
app.get("/health", (req, res) => {
  const memoryUsage = process.memoryUsage();
  res.status(200).json({
    status: "ok",
    timestamp: new Date().toISOString(),
    memory: {
      rss: Math.round(memoryUsage.rss / 1024 / 1024) + "MB",
      heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024) + "MB",
      heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024) + "MB",
    },
  });
});

// Routes
app.use("/api", router);

// Swagger documentation
console.log("Setting up Swagger documentation at /api-docs");
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(specs, {
    customCss: ".swagger-ui .topbar { display: none }",
    customSiteTitle: "Paca Models API Documentation",
  })
);
console.log("Swagger documentation setup complete");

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

// Memory monitoring interval
let memoryMonitoringInterval: NodeJS.Timeout | null = null;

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

    // Start memory monitoring
    memoryMonitoringInterval = startMemoryMonitoring(1 * 60 * 1000); // Check every minute

    // Start virtual token price tracking job
    /*if (process.env.BONDING_CONTRACT_ADDRESS) {
      // scheduleVirtualTokenPriceTracking();
      // logger.info("Started virtual token price tracking job");

      // Initialize price history scheduler with a delay to allow server to stabilize
      setTimeout(async () => {
        try {
          await initializePriceHistoryScheduler();
          logger.info("Price history scheduler initialized");
        } catch (error) {
          logger.error(
            "Failed to initialize price history scheduler:",
            error instanceof Error ? error.message : String(error)
          );
        }
      }, 30000); // 30 second delay
    } else {
      logger.warn(
        "BONDING_CONTRACT_ADDRESS not set, skipping virtual token price tracking and price history scheduler"
      );
    }*/

    // Preload all price history
    // await preloadAllPriceHistory();
    // logger.info("All price history preloaded");

    // Start hourly price history update
    startHourlyPriceHistoryUpdate();
    logger.info("Hourly price history update started");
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

  let server: any;

  // Always use HTTP server
  server = http.createServer(app);
  logger.info("Starting HTTP server...");

  server.listen(PORT, () => {
    const addr = server.address();
    logger.info(`Server started`, {
      port: PORT,
      protocol: "HTTP",
      environment: process.env.NODE_ENV,
      nodeVersion: process.version,
      address: typeof addr === "string" ? addr : addr?.address,
      family: typeof addr === "string" ? null : addr?.family,
      url: `http://localhost:${PORT}`,
    });

    // Log memory usage after server start
    monitorMemory("Server started");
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
  server.on("error", (error: any) => {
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

    // Stop memory monitoring if active
    if (memoryMonitoringInterval) {
      clearInterval(memoryMonitoringInterval);
      logger.info("Memory monitoring stopped");
    }

    server.close(() => {
      logger.info("Server closed");

      // Log final memory usage
      monitorMemory("Final memory usage before exit");

      // Wait a bit for logs to flush
      setTimeout(() => {
        process.exit(0);
      }, 1000);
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

// Handle uncaught exceptions and unhandled rejections
process.on("uncaughtException", (error) => {
  logger.error("Uncaught Exception:", {
    error: {
      message: error.message,
      stack: error.stack,
    },
  });
  monitorMemory("Uncaught Exception Memory State");

  // Exit with error in production, but stay alive in development
  if (process.env.NODE_ENV === "production") {
    process.exit(1);
  }
});

process.on("unhandledRejection", (reason, promise) => {
  logger.error("Unhandled Promise Rejection:", {
    reason: reason instanceof Error ? reason.message : String(reason),
    stack: reason instanceof Error ? reason.stack : undefined,
  });
  monitorMemory("Unhandled Rejection Memory State");
});

// Export for testing
export default app;
