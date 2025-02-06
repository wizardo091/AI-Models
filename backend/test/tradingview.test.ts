import request from 'supertest';
import { expect } from 'chai';
import { app } from '../src/server';
import tradingViewService from '../src/services/tradingview.service';
import sinon from 'sinon';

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
    let historyStub: sinon.SinonStub;

    beforeEach(() => {
      historyStub = sinon.stub(tradingViewService, 'getHistory');
    });

    afterEach(() => {
      historyStub.restore();
    });

    it('should return error if parameters are missing', async () => {
      const response = await request(app)
        .get('/api/udf/history')
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).to.have.property('error');
    });

    it('should return history data for valid parameters', async () => {
      const mockHistory = {
        s: 'ok',
        t: [1000000],
        o: [100],
        h: [110],
        l: [90],
        c: [105],
        v: [1000]
      };

      historyStub.resolves(mockHistory);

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
      expect(response.body).to.have.property('t');
      expect(response.body).to.have.property('o');
      expect(response.body).to.have.property('h');
      expect(response.body).to.have.property('l');
      expect(response.body).to.have.property('c');
      expect(response.body).to.have.property('v');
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