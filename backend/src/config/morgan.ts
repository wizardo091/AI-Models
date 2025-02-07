import logger from './logger';

// Create a stream object with a 'write' function that will be used by `morgan`
export const stream = {
  write: (message: string) => {
    // Remove the newline character that morgan adds
    const log = message.trim();
    logger.http(log);
  },
}; 