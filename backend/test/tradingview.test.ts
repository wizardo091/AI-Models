import request from 'supertest';
import { expect } from 'chai';
import { app } from '../src/server';
import tradingViewService from '../src/services/tradingview.service';
import sinon from 'sinon';
import { providers, BigNumber } from 'ethers';

describe('TradingView UDF API', () => {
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
    let mockProvider: sinon.SinonStubbedInstance<providers.JsonRpcProvider>;

    beforeEach(() => {
      // Create a stubbed provider with default responses
      const mockBlock = {
        hash: '0x123',
        parentHash: '0x456',
        number: 1000,
        timestamp: 1000000,
        nonce: '0x0',
        difficulty: 0,
        _difficulty: BigNumber.from(0),
        gasLimit: BigNumber.from(0),
        gasUsed: BigNumber.from(0),
        miner: '0x0',
        extraData: '0x0',
        transactions: [] as string[],
        baseFeePerGas: null as null | BigNumber,
        _baseFeePerGas: null as null | BigNumber
      };

      mockProvider = {
        getLogs: sinon.stub().resolves([]),
        getBlock: sinon.stub().resolves(mockBlock as providers.Block),
        getBlockNumber: sinon.stub().resolves(1000)
      } as any;

      // Replace the provider in tradingViewService
      (tradingViewService as any).provider = mockProvider;

      // Clear any cached data
      (tradingViewService as any).cache.clear();
    });

    afterEach(() => {
      sinon.restore();
    });

    it('should return error if parameters are missing', async () => {
      const response = await request(app)
        .get('/api/udf/history')
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).to.have.property('error');
    });

    it('should return history data for valid parameters', async () => {
      // Setup stubs with event data
      mockProvider.getLogs.resolves([
        { blockNumber: 1000 },
        { blockNumber: 1001 },
        { blockNumber: 1002 }
      ] as any[]);

      const response = await request(app)
        .get('/api/udf/history')
        .query({
          from: '1000000',
          to: '2000000',
          resolution: '60'
        })
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body).to.have.property('s', 'ok');
      expect(response.body).to.have.property('t').that.is.an('array');
      expect(response.body).to.have.property('o').that.is.an('array');
      expect(response.body).to.have.property('h').that.is.an('array');
      expect(response.body).to.have.property('l').that.is.an('array');
      expect(response.body).to.have.property('c').that.is.an('array');
      expect(response.body).to.have.property('v').that.is.an('array');

      // Verify the stubs were called
      expect(mockProvider.getLogs.called).to.be.true;
      expect(mockProvider.getBlockNumber.called).to.be.true;
    });

    it('should return no_data when no events are found', async () => {
      // Reset all stubs before this test
      mockProvider.getLogs.reset();
      mockProvider.getBlock.reset();
      mockProvider.getBlockNumber.reset();

      // Setup minimal stubs for the no_data case
      mockProvider.getBlockNumber.resolves(1000);
      // Mock getBlock to return blocks with timestamps for binary search
      mockProvider.getBlock.callsFake((blockNumber: number) => {
        return Promise.resolve({
          hash: '0x123',
          parentHash: '0x456',
          number: blockNumber,
          timestamp: blockNumber * 1000, // Simple mapping of block number to timestamp
          nonce: '0x0',
          difficulty: 0,
          _difficulty: BigNumber.from(0),
          gasLimit: BigNumber.from(0),
          gasUsed: BigNumber.from(0),
          miner: '0x0',
          extraData: '0x0',
          transactions: [] as string[],
          baseFeePerGas: null as null | BigNumber,
          _baseFeePerGas: null as null | BigNumber
        } as providers.Block);
      });
      mockProvider.getLogs.resolves([]);

      const response = await request(app)
        .get('/api/udf/history')
        .query({
          from: '1000000',
          to: '2000000',
          resolution: '60'
        })
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body).to.have.property('s', 'no_data');
      expect(mockProvider.getLogs.called).to.be.true;
      // getBlock will be called during timestamp lookup, but no events means no price data lookup
      expect(mockProvider.getLogs.calledOnce).to.be.true;
    });
  });

  describe('GET /api/udf/search', () => {
    it('should return error if query is missing', async () => {
      const response = await request(app)
        .get('/api/udf/search')
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).to.have.property('error');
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
  });
}); 