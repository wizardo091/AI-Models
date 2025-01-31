import { expect } from 'chai';
import request from 'supertest';
import path from 'path';
import fs from 'fs';
import { app, connectDB } from '../../src/server';
import logger from '../../src/config/logger';
import { createServiceLogger } from '../../src/utils/logUtils';
import mongoose from 'mongoose';

describe('Logging System', () => {
  const logDir = path.join(process.cwd(), 'logs');
  const today = new Date().toISOString().split('T')[0];
  const logFile = path.join(logDir, `application-${today}.log`);

  before(async () => {
    // Ensure logs directory exists
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir);
    }
    // Connect to test database
    await connectDB();
  });

  after(async () => {
    // Disconnect from test database
    await mongoose.disconnect();
  });

  describe('Basic Logging', () => {
    it('should write to log file', async () => {
      const testMessage = `Test log message ${Date.now()}`;
      logger.info(testMessage);
      
      // Give the logger time to write
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const files = fs.readdirSync(logDir);
      const todayLog = files.find(f => f.includes(new Date().toISOString().split('T')[0]));
      
      expect(todayLog).to.exist;
      const logContent = fs.readFileSync(path.join(logDir, todayLog!), 'utf8');
      expect(logContent).to.include(testMessage);
    });

    it('should format JSON logs correctly', async () => {
      const testData = { key: 'value', nested: { test: true } };
      logger.info('Test structured log', testData);
      
      await new Promise(resolve => setTimeout(resolve, 100));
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
      
      await new Promise(resolve => setTimeout(resolve, 100));

      const logContent = fs.readFileSync(logFile, 'utf8');
      const lastLine = logContent.trim().split('\n').pop();
      const parsedLog = JSON.parse(lastLine!);
      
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

      await new Promise(resolve => setTimeout(resolve, 100));

      const newLogContent = fs.readFileSync(logFile, 'utf8');
      const newLogLines = newLogContent.trim().split('\n').length;
      
      // Should have at least one new log line
      expect(newLogLines).to.be.greaterThan(initialLogLines);
    });

    it('should log error details', async () => {
      const initialLogContent = fs.readFileSync(logFile, 'utf8');
      const initialLogLines = initialLogContent.trim().split('\n').length;

      // Trigger an error
      await request(app)
        .post('/api/non-existent')
        .send({ test: 'data' })
        .expect(404);

      await new Promise(resolve => setTimeout(resolve, 100));

      const newLogContent = fs.readFileSync(logFile, 'utf8');
      const newLines = newLogContent.trim().split('\n').slice(initialLogLines);
      
      // Find the error log
      const errorLog = newLines
        .map(line => JSON.parse(line))
        .find(log => log.level === 'error');

      expect(errorLog).to.exist;
      expect(errorLog.request).to.exist;
      expect(errorLog.request.method).to.equal('POST');
      expect(errorLog.request.url).to.equal('/api/non-existent');
    });
  });
}); 