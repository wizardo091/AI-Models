import { expect } from 'chai';
import request from 'supertest';
import express from 'express';
import { security } from '../../src/middleware/security';

describe('Security Middleware', () => {
  let app: express.Application;

  before(() => {
    app = express();
    app.use(security);
    // Add a test route
    app.get('/test', (req, res) => {
      res.send('test');
    });
  });

  it('should set Content-Security-Policy header', async () => {
    const response = await request(app).get('/test');
    expect(response.headers['content-security-policy']).to.exist;
    expect(response.headers['content-security-policy']).to.include("default-src 'self'");
    expect(response.headers['content-security-policy']).to.include("https://huggingface.co");
  });

  it('should set Cross-Origin headers', async () => {
    const response = await request(app).get('/test');
    expect(response.headers['cross-origin-embedder-policy']).to.exist;
    expect(response.headers['cross-origin-opener-policy']).to.exist;
    expect(response.headers['cross-origin-resource-policy']).to.exist;
  });

  it('should set HSTS header', async () => {
    const response = await request(app).get('/test');
    expect(response.headers['strict-transport-security']).to.exist;
    expect(response.headers['strict-transport-security']).to.include('max-age=31536000');
    expect(response.headers['strict-transport-security']).to.include('includeSubDomains');
    expect(response.headers['strict-transport-security']).to.include('preload');
  });

  it('should set other security headers', async () => {
    const response = await request(app).get('/test');
    expect(response.headers['x-dns-prefetch-control']).to.exist;
    expect(response.headers['x-frame-options']).to.equal('DENY');
    expect(response.headers['x-powered-by']).to.not.exist;
    expect(response.headers['x-content-type-options']).to.equal('nosniff');
    expect(response.headers['referrer-policy']).to.equal('strict-origin-when-cross-origin');
    expect(response.headers['x-xss-protection']).to.exist;
  });
}); 