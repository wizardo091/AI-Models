import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import path from 'path';

interface LogInfo {
  timestamp: string;
  level: string;
  message: string;
  [key: string]: any;
}

// Define log levels
const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4,
};

// Define different colors for each level
const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'blue',
};

// Tell winston about our colors
winston.addColors(colors);

// Create format for console output
const consoleFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss:ms' }),
  winston.format.colorize({ all: true }),
  winston.format.printf(
    (info) => `${info.timestamp as string} ${info.level}: ${info.message}`,
  ),
);

// Create format for file output (JSON for better parsing)
const fileFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss:ms' }),
  winston.format.errors({ stack: true }),
  winston.format.splat(),
  winston.format.json()
);

// Define file rotation transport
const fileRotateTransport = new DailyRotateFile({
  filename: path.join('logs', 'application-%DATE%.log'),
  datePattern: 'YYYY-MM-DD',
  zippedArchive: true,
  maxSize: '20m',
  maxFiles: '14d',
  format: fileFormat,
});

// Create the logger instance
const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  levels,
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.splat(),
    winston.format.json()
  ),
  defaultMeta: { environment: process.env.NODE_ENV },
  transports: process.env.NODE_ENV === 'test' 
    ? [] // No transports in test by default, tests will add their own
    : [
        // Always write to rotating file
        fileRotateTransport,
        // Write to console in development
        ...(process.env.NODE_ENV !== 'production'
          ? [
              new winston.transports.Console({
                format: consoleFormat,
              }),
            ]
          : []),
      ],
  // Handle exceptions and rejections
  exceptionHandlers: [
    new winston.transports.File({ filename: path.join('logs', 'exceptions.log') }),
  ],
  rejectionHandlers: [
    new winston.transports.File({ filename: path.join('logs', 'rejections.log') }),
  ],
});

// Create a stream object for Morgan integration
export const stream = {
  write: (message: string) => {
    try {
      const [method, url, status] = message.trim().split(' ');
      logger.http('HTTP Request', { method, url, status: parseInt(status, 10) });
    } catch (error) {
      logger.http(message.trim());
    }
  },
};

// Add a custom log method that preserves metadata
export const log = (level: keyof typeof levels, message: string, meta: Record<string, any> = {}) => {
  const logMessage = {
    message,
    ...meta
  };
  logger[level](logMessage);
};

export default logger; 