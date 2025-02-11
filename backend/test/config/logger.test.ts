import { expect } from 'chai';
import request from 'supertest';
import path from 'path';
import fs from 'fs';
import { app } from '../../src/server';
import logger from '../../src/config/logger';
import { createServiceLogger } from '../../src/utils/logUtils';
import winston from 'winston';

describe('Logging System', () => {
  const logDir = path.join(process.cwd(), 'logs');
  const today = new Date().toISOString().split('T')[0];
  const logFile = path.join(logDir, `application-${today}.log`);

  before(() => {
    // Ensure logs directory exists
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir);
    }

    // Configure test logger
    logger.clear(); // Remove all transports
    logger.add(new winston.transports.File({
      filename: logFile,
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
      )
    }));
  });

  afterEach(() => {
    // Clear the log file after each test
    if (fs.existsSync(logFile)) {
      fs.writeFileSync(logFile, '');
    }
  });

  describe('Basic Logging', () => {
    it('should write to log file', async () => {
      const testMessage = `Test log message ${Date.now()}`;
      logger.info(testMessage);
      
      // Give the logger time to write
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const logContent = fs.readFileSync(logFile, 'utf8');
      const lastLine = logContent.trim().split('\n').pop();
      const parsedLog = JSON.parse(lastLine!);
      
      expect(parsedLog.message).to.equal(testMessage);
      expect(parsedLog.level).to.equal('info');
    });

    it('should format JSON logs correctly', async () => {
      const testData = { key: 'value', nested: { test: true } };
      logger.info('Test structured log', testData);
      
      await new Promise(resolve => setTimeout(resolve, 500));

      const logContent = fs.readFileSync(logFile, 'utf8');
      const lastLine = logContent.trim().split('\n').pop();
      const parsedLog = JSON.parse(lastLine!);
      
      expect(parsedLog.message).to.equal('Test structured log');
      expect(parsedLog.key).to.equal('value');
      expect(parsedLog.nested).to.deep.equal({ test: true });
    });
  });

  describe('Service Logger', () => {
    const serviceLogger = createServiceLogger('Test Service');

    it('should log service context correctly', async () => {
      const testMessage = 'Test service log';
      serviceLogger.info(testMessage, {
        method: 'testMethod',
        params: { test: true }
      });
      
      await new Promise(resolve => setTimeout(resolve, 500));

      const logContent = fs.readFileSync(logFile, 'utf8');
      const lastLine = logContent.trim().split('\n').pop();
      const parsedLog = JSON.parse(lastLine!);
      
      expect(parsedLog.message).to.equal(testMessage);
      expect(parsedLog.service).to.equal('Test Service');
      expect(parsedLog.method).to.equal('testMethod');
      expect(parsedLog.params).to.deep.equal({ test: true });
    });
  });

  describe('HTTP Request Logging', () => {
    it('should log API requests', async () => {
      const initialLogContent = fs.readFileSync(logFile, 'utf8');
      const initialLogLines = initialLogContent.trim().split('\n').length;

      // Make a test request
      await request(app)
        .get('/api/non-existent')
        .expect(404);

      await new Promise(resolve => setTimeout(resolve, 500));

      const newLogContent = fs.readFileSync(logFile, 'utf8');
      const newLogLines = newLogContent.trim().split('\n');
      const httpLogs = newLogLines.slice(initialLogLines)
        .map(line => JSON.parse(line))
        .filter(log => log.level === 'http');
      
      expect(httpLogs.length).to.be.greaterThan(0);
      const httpLog = httpLogs[0];
      expect(httpLog.method).to.equal('GET');
      expect(httpLog.url).to.equal('/api/non-existent');
      expect(httpLog.status).to.equal(404);
    });

    it('should log error details', async () => {
      const initialLogContent = fs.readFileSync(logFile, 'utf8');
      const initialLogLines = initialLogContent.trim().split('\n').length;

      // Trigger an error
      await request(app)
        .post('/api/non-existent')
        .send({ test: 'data' })
        .expect(404);

      await new Promise(resolve => setTimeout(resolve, 1000));

      const newLogContent = fs.readFileSync(logFile, 'utf8');
      const newLines = newLogContent.trim().split('\n').slice(initialLogLines);
      const errorLogs = newLines
        .map(line => JSON.parse(line))
        .filter(log => log.level === 'error' || (log.level === 'http' && log.status >= 400));

      expect(errorLogs.length).to.be.greaterThan(0);
      const errorLog = errorLogs[0];
      expect(errorLog.method).to.equal('POST');
      expect(errorLog.url).to.equal('/api/non-existent');
      expect(errorLog.status).to.equal(404);
    });
  });
}); 