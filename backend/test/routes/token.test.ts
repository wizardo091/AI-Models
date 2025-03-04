import 'mocha';
import { expect } from 'chai';
import request from 'supertest';
import sinon from 'sinon';
import { app } from '../../src/server';
import * as tokenServiceModule from '../../src/services/tokenService';
import { TokenInfo } from '../../src/types/token';

describe('Token Routes', () => {
  let sandbox: sinon.SinonSandbox;
  let getAllTokensStub: sinon.SinonStub;

  beforeEach(() => {
    sandbox = sinon.createSandbox();
    
    // Create a stub for getAllTokens that we can control in each test
    getAllTokensStub = sandbox.stub();
    
    // Replace the getAllTokens method on the token service
    sandbox.stub(tokenServiceModule.default, 'getAllTokens').callsFake(getAllTokensStub);
  });

  afterEach(() => {
    sandbox.restore();
  });

  describe('GET /api/tokens', () => {
    it('should return token list successfully', async () => {
      const mockTokens: TokenInfo[] = [{
        Token: "llama-2-70b",
        MarketCap: "$1000000.00",
        hrChg24: "11.11%",
        imgurl: "https://example.com/avatar.jpg",
        TVL: "$500000.00",
        Holders: "100",
        contractAddress: "0x1234567890123456789012345678901234567890",
        website: "https://huggingface.co/meta-llama/Llama-2-70b"
      }];

      // Set up the stub to return our mock tokens
      getAllTokensStub.resolves(mockTokens);

      const response = await request(app)
        .get('/api/tokens')
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body).to.deep.equal(mockTokens);
    });

    it('should handle errors gracefully', async () => {
      // Set up the stub to throw an error
      getAllTokensStub.rejects(new Error('Service error'));

      const response = await request(app)
        .get('/api/tokens')
        .expect('Content-Type', /json/)
        .expect(500);

      expect(response.body).to.have.property('error');
      expect(response.body.error).to.equal('Failed to fetch tokens');
    });
  });
}); 