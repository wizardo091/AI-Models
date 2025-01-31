import { expect } from 'chai';
import request from 'supertest';
import fs from 'fs';
import path from 'path';
import { app, connectDB } from '../src/server';
import logger from '../src/config/logger';
import { createServiceLogger } from '../src/utils/logUtils';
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
      const testMessage = 'Test log message ' + Date.now();
      logger.info(testMessage);
      
      // Wait a bit for file writing
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const logContent = fs.readFileSync(logFile, 'utf8');
      expect(logContent).to.include(testMessage);
    });

    it('should format JSON logs correctly', async () => {
      const testData = {
        action: 'test',
        value: 123
      };
      
      logger.info('Test structured log', testData);
      
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const logContent = fs.readFileSync(logFile, 'utf8');
      const lastLine = logContent.trim().split('\n').pop();
      const parsedLog = JSON.parse(lastLine!);
      
      expect(parsedLog).to.have.property('timestamp');
      expect(parsedLog).to.have.property('level', 'info');
      expect(parsedLog.action).to.equal('test');
      expect(parsedLog.value).to.equal(123);
    });
  });

  describe('Service Logger', () => {
    const serviceLogger = createServiceLogger('TestService');

    it('should log service context correctly', async () => {
      const method = 'testMethod';
      const params = { id: 123 };
      
      serviceLogger.info('Test service log', { method, params });
      
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const logContent = fs.readFileSync(logFile, 'utf8');
      const lastLine = logContent.trim().split('\n').pop();
      const parsedLog = JSON.parse(lastLine!);
      
      expect(parsedLog.service).to.equal('TestService');
      expect(parsedLog.method).to.equal(method);
      expect(parsedLog.params).to.deep.equal(params);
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