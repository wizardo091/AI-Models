/**
 * Token Service Monitor
 * This script monitors the token service API and logs responses to help diagnose issues
 */

const axios = require('axios');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Configuration
const config = {
  baseUrl: process.env.API_URL || 'http://localhost:3001',
  checkInterval: 60 * 1000, // 1 minute
  logDir: path.join(__dirname, '../logs'),
  logRetention: 7, // Days to keep logs
};

// Ensure log directory exists
if (!fs.existsSync(config.logDir)) {
  fs.mkdirSync(config.logDir, { recursive: true });
  console.log(`Created log directory: ${config.logDir}`);
}

// Log file setup
const logFile = path.join(config.logDir, `token-monitor-${new Date().toISOString().split('T')[0]}.log`);

// Logging function
function log(message, level = 'INFO') {
  const timestamp = new Date().toISOString();
  const logEntry = `[${timestamp}] [${level}] ${message}\n`;
  
  console.log(logEntry.trim());
  fs.appendFileSync(logFile, logEntry);
}

// Function to check token service
async function checkTokenService() {
  try {
    log('Checking token service API...');
    
    // Fetch tokens
    const startTime = Date.now();
    const response = await axios.get(`${config.baseUrl}/api/tokens`, {
      timeout: 30000, // 30 second timeout
    });
    const responseTime = Date.now() - startTime;
    
    const tokens = response.data;
    
    // Analyze the response
    const tokenCount = tokens.length;
    const fallbackTokens = tokens.filter(token => 
      token.isFallback === true || 
      (token.Token && token.Token.startsWith('Token-')) || 
      (token.Token && token.Token.startsWith('PENDING'))
    );
    const fallbackCount = fallbackTokens.length;
    const realTokenCount = tokenCount - fallbackCount;
    
    // Log the results
    log(`Token service response time: ${responseTime}ms`);
    log(`Total tokens: ${tokenCount} (${realTokenCount} real, ${fallbackCount} fallback)`);
    
    if (fallbackCount > 0 && realTokenCount === 0) {
      log(`WARNING: All tokens are fallbacks! Possible RPC connection issue.`, 'WARN');
    } else if (fallbackCount > realTokenCount) {
      log(`WARNING: More fallback tokens (${fallbackCount}) than real tokens (${realTokenCount})`, 'WARN');
    }
    
    // Check health endpoint to verify overall service health
    try {
      const healthResponse = await axios.get(`${config.baseUrl}/api/health`);
      log(`Health check: ${healthResponse.status === 200 ? 'OK' : 'FAILED'}`);
    } catch (healthError) {
      log(`Health check failed: ${healthError.message}`, 'ERROR');
    }
    
    // If a significant number of fallback tokens were found, log their addresses
    if (fallbackCount > 0) {
      const fallbackAddresses = fallbackTokens.map(token => token.contractAddress);
      log(`Fallback token addresses: ${JSON.stringify(fallbackAddresses)}`);
    }
    
    return {
      success: true,
      tokenCount,
      realTokenCount,
      fallbackCount,
      responseTime
    };
  } catch (error) {
    log(`Error checking token service: ${error.message}`, 'ERROR');
    if (error.response) {
      log(`Response status: ${error.response.status}`, 'ERROR');
      log(`Response data: ${JSON.stringify(error.response.data)}`, 'ERROR');
    }
    return {
      success: false,
      error: error.message
    };
  }
}

// Clean up old log files
function cleanupOldLogs() {
  try {
    const files = fs.readdirSync(config.logDir);
    const now = new Date();
    
    files.forEach(file => {
      if (file.startsWith('token-monitor-')) {
        const filePath = path.join(config.logDir, file);
        const fileStat = fs.statSync(filePath);
        const fileDate = new Date(fileStat.mtime);
        const daysDiff = Math.floor((now - fileDate) / (1000 * 60 * 60 * 24));
        
        if (daysDiff > config.logRetention) {
          fs.unlinkSync(filePath);
          console.log(`Deleted old log file: ${file}`);
        }
      }
    });
  } catch (error) {
    console.error(`Error cleaning up logs: ${error.message}`);
  }
}

// Start monitoring
function startMonitoring() {
  log('Token service monitoring started', 'INFO');
  
  // Clean up old logs on startup
  cleanupOldLogs();
  
  // Perform initial check
  checkTokenService();
  
  // Set up interval for regular checks
  const intervalId = setInterval(async () => {
    await checkTokenService();
  }, config.checkInterval);
  
  // Clean up logs daily
  const midnightCleanup = setInterval(() => {
    const hour = new Date().getHours();
    if (hour === 0) { // Midnight
      cleanupOldLogs();
    }
  }, 60 * 60 * 1000); // Check every hour
  
  // Handle graceful shutdown
  process.on('SIGINT', () => {
    log('Monitoring stopped', 'INFO');
    clearInterval(intervalId);
    clearInterval(midnightCleanup);
    process.exit(0);
  });
}

// Start the monitoring
startMonitoring(); 