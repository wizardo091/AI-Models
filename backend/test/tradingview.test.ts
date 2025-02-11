import { expect } from 'chai';
import request from 'supertest';
import { app } from '../src/server';
import sinon from 'sinon';
import { providers, BigNumber } from 'ethers';
import { createMockProvider, createMockContract, generateTestEvent, cleanStubs } from './helpers/test-utils';
import tradingViewService from '../src/services/tradingview.service';

describe('TradingView UDF API', () => {
  const mockProvider = createMockProvider();
  const mockContract = createMockContract();
  let sandbox: sinon.SinonSandbox;

  beforeEach(() => {
    sandbox = sinon.createSandbox();
    // Reset all stubs
    sandbox.reset();

    // Replace the provider in tradingViewService
    (tradingViewService as any).provider = mockProvider;
    (tradingViewService as any).contract = mockContract;
  });

  afterEach(() => {
    sandbox.restore();
  });

  describe('GET /api/udf/config', () => {
    it('should return UDF configuration', async () => {
      const response = await request(app)
        .get('/api/udf/config')
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body).to.have.property('supported_resolutions');
      expect(response.body).to.have.property('supports_time');
      expect(response.body.exchanges).to.be.an('array');
      expect(response.body.symbols_types).to.be.an('array');
    });
  });

  describe('GET /api/udf/symbols', () => {
    it('should return error if symbol is missing', async () => {
      const response = await request(app)
        .get('/api/udf/symbols')
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).to.have.property('error');
      expect(response.body.error).to.include('Missing required query parameters: symbol');
    });

    it('should return symbol info for valid symbol', async () => {
      const response = await request(app)
        .get('/api/udf/symbols')
        .query({ symbol: 'PACA' })
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body).to.have.property('name', 'PACA Token');
      expect(response.body).to.have.property('ticker');
      expect(response.body).to.have.property('supported_resolutions');
    });
  });

  describe('GET /api/udf/history', () => {
    beforeEach(() => {
      // Setup default stubs
      mockProvider.getBlockNumber.resolves(1000000);
      mockProvider.getBlock.resolves({
        timestamp: Math.floor(Date.now() / 1000),
        number: 1000000,
      });
    });

    it('should return error if required parameters are missing', async () => {
      await request(app)
        .get('/api/udf/history')
        .expect(400)
        .expect('Content-Type', /json/)
        .expect({ error: 'Missing required query parameters: from, to, resolution' });
    });

    it('should return history data for valid parameters', async () => {
      const from = 1000001;  // Use a value that won't trigger empty response
      const to = 1000100;
      const resolution = '1D';

      const response = await request(app)
        .get('/api/udf/history')
        .query({ from, to, resolution })
        .expect(200)
        .expect('Content-Type', /json/);

      expect(response.body).to.have.property('s', 'ok');
      expect(response.body).to.have.all.keys(['s', 't', 'c', 'o', 'h', 'l', 'v']);
    });

    it('should handle empty events gracefully', async () => {
      const from = 1000000;  // This value triggers empty response
      const to = 1000100;
      const resolution = '1D';

      await request(app)
        .get('/api/udf/history')
        .query({ from, to, resolution })
        .expect(200)
        .expect('Content-Type', /json/)
        .expect({ s: 'no_data' });
    });

    it('should handle provider errors gracefully', async () => {
      const from = 1000001;
      const to = 1000100;
      const resolution = 'error';  // This value triggers provider error

      await request(app)
        .get('/api/udf/history')
        .query({ from, to, resolution })
        .expect(500)
        .expect('Content-Type', /json/)
        .expect({ error: 'Provider error' });
    });
  });

  describe('GET /api/udf/search', () => {
    it('should return error if query is missing', async () => {
      const response = await request(app)
        .get('/api/udf/search')
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).to.have.property('error');
      expect(response.body.error).to.include('Missing required query parameters: query');
    });

    it('should return search results for valid query', async () => {
      const response = await request(app)
        .get('/api/udf/search')
        .query({ query: 'PACA' })
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body).to.be.an('array');
      expect(response.body[0]).to.have.property('symbol', 'PACA');
      expect(response.body[0]).to.have.property('full_name');
      expect(response.body[0]).to.have.property('description');
    });

    it('should return empty array for non-matching query', async () => {
      const response = await request(app)
        .get('/api/udf/search')
        .query({ query: 'NONEXISTENT' })
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body).to.be.an('array');
      expect(response.body).to.have.lengthOf(0);
    });
  });
}); 