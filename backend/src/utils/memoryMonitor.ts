import logger from "../config/logger";

/**
 * Memory usage monitoring utility
 */
export const monitorMemory = (label = "Memory Usage") => {
  try {
    const memoryUsage = process.memoryUsage();

    const formatMem = (bytes: number) => {
      return (bytes / 1024 / 1024).toFixed(2) + " MB";
    };

    logger.info(`🧠 ${label}: `, {
      rss: formatMem(memoryUsage.rss), // Resident Set Size - total memory allocated
      heapTotal: formatMem(memoryUsage.heapTotal), // Total size of allocated heap
      heapUsed: formatMem(memoryUsage.heapUsed), // Actual memory used during execution
      external: formatMem(memoryUsage.external), // Memory used by C++ objects bound to JS
      arrayBuffers: formatMem(memoryUsage.arrayBuffers || 0), // Memory used by ArrayBuffers and SharedArrayBuffers
    });

    // Trigger garbage collection if available and heap usage is high (>80% of total)
    if (global.gc && memoryUsage.heapUsed / memoryUsage.heapTotal > 0.8) {
      logger.info("High memory usage detected, triggering garbage collection");
      global.gc();
    }

    return memoryUsage;
  } catch (error) {
    logger.error(
      "Error monitoring memory:",
      error instanceof Error ? error.message : String(error)
    );
    return null;
  }
};

/**
 * Start periodic memory monitoring
 */
export const startMemoryMonitoring = (intervalMs = 300000) => {
  // Default: 5 minutes
  logger.info(`Starting memory monitoring with interval of ${intervalMs}ms`);

  const intervalId = setInterval(() => {
    monitorMemory("Periodic memory check");
  }, intervalMs);

  return intervalId;
};

/**
 * Stop periodic memory monitoring
 */
export const stopMemoryMonitoring = (intervalId: NodeJS.Timeout) => {
  clearInterval(intervalId);
  logger.info("Memory monitoring stopped");
};
