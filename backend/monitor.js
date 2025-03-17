const http = require('http');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

// Configuration
const HEALTH_CHECK_URL = 'http://localhost:3001/health';
const CHECK_INTERVAL = 60000; // Check every minute
const RESTART_COMMAND = 'npm run start';
const LOG_FILE = path.join(__dirname, 'logs', 'monitor.log');

// Ensure log directory exists
const logDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

// Log function
function log(message) {
  const timestamp = new Date().toISOString();
  const logMessage = `${timestamp} - ${message}\n`;
  console.log(logMessage.trim());
  fs.appendFileSync(LOG_FILE, logMessage);
}

// Check server health
function checkHealth() {
  log('Checking server health...');
  
  const request = http.get(HEALTH_CHECK_URL, { timeout: 10000 }, (res) => {
    let data = '';
    
    res.on('data', (chunk) => {
      data += chunk;
    });
    
    res.on('end', () => {
      if (res.statusCode === 200) {
        try {
          const response = JSON.parse(data);
          log(`Server is healthy. Status: ${response.status}, Timestamp: ${response.timestamp}`);
        } catch (error) {
          log(`Error parsing health check response: ${error.message}`);
        }
      } else {
        log(`Server returned non-200 status code: ${res.statusCode}`);
        restartServer();
      }
    });
  });
  
  request.on('error', (error) => {
    log(`Health check failed: ${error.message}`);
    restartServer();
  });
  
  request.on('timeout', () => {
    log('Health check timed out');
    request.destroy();
    restartServer();
  });
}

// Restart the server
function restartServer() {
  log('Attempting to restart server...');
  
  exec('taskkill /F /IM node.exe', (error) => {
    if (error) {
      log(`Error stopping server: ${error.message}`);
    } else {
      log('Server process stopped');
    }
    
    // Start the server again
    log('Starting server...');
    exec(RESTART_COMMAND, (error, stdout, stderr) => {
      if (error) {
        log(`Error starting server: ${error.message}`);
        return;
      }
      
      if (stderr) {
        log(`Server start stderr: ${stderr}`);
      }
      
      log('Server restarted successfully');
      log(`Server output: ${stdout}`);
    });
  });
}

// Start monitoring
log('Server monitor started');
checkHealth(); // Initial check
setInterval(checkHealth, CHECK_INTERVAL);

// Handle process termination
process.on('SIGINT', () => {
  log('Monitor stopping...');
  process.exit(0);
});

log(`Monitoring server health every ${CHECK_INTERVAL / 1000} seconds`); 