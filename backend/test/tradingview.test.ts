import { expect } from 'chai';
import request from 'supertest';
import { app } from '../src/server';
import sinon from 'sinon';
import { providers, ethers } from 'ethers';
import { createMockProvider, createMockContract, generateTestEvent, cleanStubs } from './helpers/test-utils';
import tradingViewService from '../src/services/tradingview.service';

describe('TradingView UDF API', () => {
  const mockProvider = createMockProvider();
  const mockContract = createMockContract();
  
  interface MockEvent {
    blockNumber: number;
    logIndex: number;
    topics: string[];
    data: string;
    event: string;
    eventSignature: string;
    removeListener: () => void;
    getTransactionRequest: () => Promise<any>;
    decode: () => { args: any };
    getBlock: () => Promise<any>;
    getTransaction: () => Promise<any>;
    getTransactionReceipt: () => Promise<any>;
    transactionHash: string;
    blockHash: string;
    transactionIndex: number;
    removed: boolean;
    address: string;
    args: any;
    interface: any;
    parseLog: (log: any) => any;
  }

  const mockEvent: MockEvent = {
    blockNumber: 1000001,
    logIndex: 0,
    topics: [
      ethers.utils.id('Transfer(address,address,uint256)'),
      ethers.utils.hexZeroPad('0x' + '1'.repeat(40), 32),
      ethers.utils.hexZeroPad('0x' + '2'.repeat(40), 32)
    ],
    data: ethers.utils.defaultAbiCoder.encode(['uint256'], [ethers.utils.parseEther('1.0')]),
    event: 'Transfer',
    eventSignature: 'Transfer(address,address,uint256)',
    removeListener: () => {},
    getTransactionRequest: () => mockProvider.getTransaction('0x' + '1'.repeat(64)),
    decode: () => ({
      args: {
        from: '0x' + '1'.repeat(40),
        to: '0x' + '2'.repeat(40),
        value: ethers.utils.parseEther('1.0')
      }
    }),
    getBlock: () => mockProvider.getBlock(1000001),
    getTransaction: () => mockProvider.getTransaction('0x' + '1'.repeat(64)),
    getTransactionReceipt: () => mockProvider.getTransactionReceipt('0x' + '1'.repeat(64)),
    transactionHash: '0x' + '1'.repeat(64),
    blockHash: '0x' + '2'.repeat(64),
    transactionIndex: 0,
    removed: false,
    address: '0x4CE83Bdf77578f43988bFd81953072AFd59e32e6',
    args: {
      from: '0x' + '1'.repeat(40),
      to: '0x' + '2'.repeat(40),
      value: ethers.utils.parseEther('1.0')
    },
    interface: new ethers.utils.Interface([
      "event Transfer(address indexed from, address indexed to, uint256 value)",
      "event Swap(address indexed sender, uint256 amount0In, uint256 amount1In, uint256 amount0Out, uint256 amount1Out, address indexed to)"
    ]),
    parseLog: (log: any) => {
      if (log.topics[0] === ethers.utils.id('Transfer(address,address,uint256)')) {
        return {
          name: 'Transfer',
          signature: 'Transfer(address,address,uint256)',
          topic: ethers.utils.id('Transfer(address,address,uint256)'),
          args: {
            from: '0x' + '1'.repeat(40),
            to: '0x' + '2'.repeat(40),
            value: ethers.utils.parseEther('1.0')
          }
        };
      }
      return null;
    }
  };

  const mockSwapEvent: MockEvent = {
    ...mockEvent,
    blockNumber: 1000002,
    logIndex: 1,
    topics: [
      ethers.utils.id('Swap(address,uint256,uint256,uint256,uint256,address)'),
      ethers.utils.hexZeroPad('0x' + '1'.repeat(40), 32)
    ],
    data: ethers.utils.defaultAbiCoder.encode(
      ['uint256', 'uint256', 'uint256', 'uint256', 'address'],
      [
        ethers.utils.parseEther('1.0'),
        ethers.utils.parseEther('0.0'),
        ethers.utils.parseEther('0.0'),
        ethers.utils.parseEther('2.0'),
        '0x' + '2'.repeat(40)
      ]
    ),
    event: 'Swap',
    eventSignature: 'Swap(address,uint256,uint256,uint256,uint256,address)',
    removeListener: () => {},
    getTransactionRequest: () => mockProvider.getTransaction('0x' + '2'.repeat(64)),
    decode: () => ({
      args: {
        sender: '0x' + '1'.repeat(40),
        amount0In: ethers.utils.parseEther('1.0'),
        amount1In: ethers.utils.parseEther('0.0'),
        amount0Out: ethers.utils.parseEther('0.0'),
        amount1Out: ethers.utils.parseEther('2.0'),
        to: '0x' + '2'.repeat(40)
      }
    }),
    getBlock: () => mockProvider.getBlock(1000002),
    getTransaction: () => mockProvider.getTransaction('0x' + '2'.repeat(64)),
    getTransactionReceipt: () => mockProvider.getTransactionReceipt('0x' + '2'.repeat(64)),
    transactionHash: '0x' + '2'.repeat(64),
    blockHash: '0x' + '3'.repeat(64),
    transactionIndex: 1,
    removed: false,
    address: '0x4CE83Bdf77578f43988bFd81953072AFd59e32e6',
    args: {
      sender: '0x' + '1'.repeat(40),
      amount0In: ethers.utils.parseEther('1.0'),
      amount1In: ethers.utils.parseEther('0.0'),
      amount0Out: ethers.utils.parseEther('0.0'),
      amount1Out: ethers.utils.parseEther('2.0'),
      to: '0x' + '2'.repeat(40)
    },
    parseLog: (log: any) => {
      if (log.topics[0] === ethers.utils.id('Swap(address,uint256,uint256,uint256,uint256,address)')) {
        return {
          name: 'Swap',
          signature: 'Swap(address,uint256,uint256,uint256,uint256,address)',
          topic: ethers.utils.id('Swap(address,uint256,uint256,uint256,uint256,address)'),
          args: {
            sender: '0x' + '1'.repeat(40),
            amount0In: ethers.utils.parseEther('1.0'),
            amount1In: ethers.utils.parseEther('0.0'),
            amount0Out: ethers.utils.parseEther('0.0'),
            amount1Out: ethers.utils.parseEther('2.0'),
            to: '0x' + '2'.repeat(40)
          }
        };
      }
      return null;
    }
  };
  let sandbox: sinon.SinonSandbox;

  beforeEach(() => {
    sandbox = sinon.createSandbox();
    // Reset all stubs
    sandbox.reset();

    // Create fresh instances of mocks
    const freshMockProvider = createMockProvider();
    const freshMockContract = createMockContract();

    // Ensure the provider has all necessary methods
    freshMockProvider.getBlockNumber = sinon.stub().resolves(1000002);
    freshMockProvider.getBlock = sinon.stub().callsFake((blockNumber) => {
      const now = Math.floor(Date.now() / 1000);
      return Promise.resolve({
        timestamp: now - (1000002 - blockNumber) * 15,
        number: blockNumber,
        hash: '0x' + blockNumber.toString(16).padStart(64, '0'),
        parentHash: '0x' + (blockNumber - 1).toString(16).padStart(64, '0'),
        difficulty: 1,
        gasLimit: ethers.BigNumber.from(8000000),
        gasUsed: ethers.BigNumber.from(2000000),
        transactions: [],
        miner: '0x' + '1'.repeat(40),
        nonce: '0x' + '0'.repeat(16)
      });
    });

    // Set up the contract with necessary methods
    freshMockContract.filters = {
      Transfer: () => ({
        address: '0x4CE83Bdf77578f43988bFd81953072AFd59e32e6',
        topics: [ethers.utils.id('Transfer(address,address,uint256)')]
      }),
      Swap: () => ({
        address: '0x4CE83Bdf77578f43988bFd81953072AFd59e32e6',
        topics: [ethers.utils.id('Swap(address,uint256,uint256,uint256,uint256,address)')]
      })
    };

    // Set up queryFilter to return test events
    freshMockContract.queryFilter = sinon.stub().callsFake((filter) => {
      const events = [];
      if (filter.topics[0] === ethers.utils.id('Transfer(address,address,uint256)')) {
        events.push({
          ...mockEvent,
          blockNumber: 1000001,
          logIndex: 0,
          getBlock: () => freshMockProvider.getBlock(1000001),
          getTransaction: () => freshMockProvider.getTransaction('0x' + '1'.repeat(64)),
          getTransactionReceipt: () => freshMockProvider.getTransactionReceipt('0x' + '1'.repeat(64))
        });
      }
      if (filter.topics[0] === ethers.utils.id('Swap(address,uint256,uint256,uint256,uint256,address)')) {
        events.push({
          ...mockSwapEvent,
          blockNumber: 1000002,
          logIndex: 1,
          getBlock: () => freshMockProvider.getBlock(1000002),
          getTransaction: () => freshMockProvider.getTransaction('0x' + '2'.repeat(64)),
          getTransactionReceipt: () => freshMockProvider.getTransactionReceipt('0x' + '2'.repeat(64))
        });
      }
      return Promise.resolve(events);
    });

    // Replace the provider and contract in tradingViewService
    (tradingViewService as any).provider = freshMockProvider;
    (tradingViewService as any).contract = freshMockContract;
    
    // Set the token address
    tradingViewService.setTokenAddress(process.env.TOKEN_ADDRESS || '0x4CE83Bdf77578f43988bFd81953072AFd59e32e6');

    // Mock findNearestBlock method
    (tradingViewService as any).findNearestBlock = sinon.stub().callsFake(async (left: number, right: number, targetTimestamp: number) => {
      // For testing, return block numbers that will match our mock events
      if (targetTimestamp < 1000002) {
        return 1000001;
      }
      return 1000002;
    });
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
        .set('x-token-address', process.env.TOKEN_ADDRESS || '0x4CE83Bdf77578f43988bFd81953072AFd59e32e6')
        .query({ symbol: 'PACA' })
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body).to.have.property('name', 'PACA');
      expect(response.body).to.have.property('ticker');
      expect(response.body).to.have.property('supported_resolutions');
    });
  });

  describe('GET /api/udf/history', () => {
    beforeEach(() => {
      // Setup default stubs
      mockProvider.getBlockNumber.resolves(1000002);
      mockProvider.getBlock = sinon.stub().callsFake((blockNumber) => {
        const now = Math.floor(Date.now() / 1000);
        return Promise.resolve({
          timestamp: now - (1000002 - blockNumber) * 15, // 15 seconds per block
          number: blockNumber,
          hash: '0x' + blockNumber.toString(16).padStart(64, '0'),
          parentHash: '0x' + (blockNumber - 1).toString(16).padStart(64, '0'),
          difficulty: 1,
          gasLimit: ethers.BigNumber.from(8000000),
          gasUsed: ethers.BigNumber.from(2000000),
          transactions: [],
          miner: '0x' + '1'.repeat(40),
          nonce: '0x' + '0'.repeat(16)
        });
      });

      // Set token address in the service
      tradingViewService.setTokenAddress('0x4CE83Bdf77578f43988bFd81953072AFd59e32e6');

      // Set up the mock contract
      (tradingViewService as any).contract = mockContract;
      (tradingViewService as any).provider = mockProvider;

      // Set up the mock contract's queryFilter to return test events
      mockContract.queryFilter = sinon.stub().callsFake((filter: any, fromBlock: number, toBlock: number) => {
        // Return mock events for Transfer filter
        if (filter.topics[0] === ethers.utils.id('Transfer(address,address,uint256)')) {
          return Promise.resolve([
            {
              ...mockEvent,
              blockNumber: fromBlock + 1,
              logIndex: 0,
              getBlock: () => mockProvider.getBlock(fromBlock + 1),
              getTransaction: () => mockProvider.getTransaction('0x' + '1'.repeat(64)),
              getTransactionReceipt: () => mockProvider.getTransactionReceipt('0x' + '1'.repeat(64))
            },
            {
              ...mockEvent,
              blockNumber: fromBlock + 2,
              logIndex: 1,
              getBlock: () => mockProvider.getBlock(fromBlock + 2),
              getTransaction: () => mockProvider.getTransaction('0x' + '2'.repeat(64)),
              getTransactionReceipt: () => mockProvider.getTransactionReceipt('0x' + '2'.repeat(64))
            }
          ]);
        }
        // Return mock events for Swap filter
        if (filter.topics[0] === ethers.utils.id('Swap(address,uint256,uint256,uint256,uint256,address)')) {
          return Promise.resolve([
            {
              ...mockSwapEvent,
              blockNumber: fromBlock + 3,
              logIndex: 2,
              getBlock: () => mockProvider.getBlock(fromBlock + 3),
              getTransaction: () => mockProvider.getTransaction('0x' + '3'.repeat(64)),
              getTransactionReceipt: () => mockProvider.getTransactionReceipt('0x' + '3'.repeat(64))
            }
          ]);
        }
        return Promise.resolve([]);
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

      // Set up the mock contract and provider
      const freshMockProvider = createMockProvider();
      const freshMockContract = createMockContract();

      // Ensure the provider has all necessary methods
      freshMockProvider.getBlockNumber = sinon.stub().resolves(1000002);
      freshMockProvider.getBlock = sinon.stub().callsFake((blockNumber) => {
        const now = Math.floor(Date.now() / 1000);
        return Promise.resolve({
          timestamp: now - (1000002 - blockNumber) * 15,
          number: blockNumber,
          hash: '0x' + blockNumber.toString(16).padStart(64, '0'),
          parentHash: '0x' + (blockNumber - 1).toString(16).padStart(64, '0'),
          difficulty: 1,
          gasLimit: ethers.BigNumber.from(8000000),
          gasUsed: ethers.BigNumber.from(2000000),
          transactions: [],
          miner: '0x' + '1'.repeat(40),
          nonce: '0x' + '0'.repeat(16)
        });
      });

      // Set up the contract with necessary methods
      freshMockContract.filters = {
        Transfer: () => ({
          address: '0x4CE83Bdf77578f43988bFd81953072AFd59e32e6',
          topics: [ethers.utils.id('Transfer(address,address,uint256)')]
        }),
        Swap: () => ({
          address: '0x4CE83Bdf77578f43988bFd81953072AFd59e32e6',
          topics: [ethers.utils.id('Swap(address,uint256,uint256,uint256,uint256,address)')]
        })
      };

      // Set up queryFilter to return test events
      freshMockContract.queryFilter = sinon.stub().callsFake((filter) => {
        const events = [];
        if (filter.topics[0] === ethers.utils.id('Transfer(address,address,uint256)')) {
          events.push({
            ...mockEvent,
            blockNumber: 1000001,
            logIndex: 0,
            getBlock: () => freshMockProvider.getBlock(1000001),
            getTransaction: () => freshMockProvider.getTransaction('0x' + '1'.repeat(64)),
            getTransactionReceipt: () => freshMockProvider.getTransactionReceipt('0x' + '1'.repeat(64))
          });
        }
        if (filter.topics[0] === ethers.utils.id('Swap(address,uint256,uint256,uint256,uint256,address)')) {
          events.push({
            ...mockSwapEvent,
            blockNumber: 1000002,
            logIndex: 1,
            getBlock: () => freshMockProvider.getBlock(1000002),
            getTransaction: () => freshMockProvider.getTransaction('0x' + '2'.repeat(64)),
            getTransactionReceipt: () => freshMockProvider.getTransactionReceipt('0x' + '2'.repeat(64))
          });
        }
        return Promise.resolve(events);
      });

      // Create a new instance of TradingViewService for this test
      const testTradingViewService = new (tradingViewService as any).constructor();
      testTradingViewService.provider = freshMockProvider;

      // Initialize the contract with the correct interface
      const iface = new ethers.utils.Interface([
        "event Transfer(address indexed from, address indexed to, uint256 value)",
        "event Swap(address indexed sender, uint256 amount0In, uint256 amount1In, uint256 amount0Out, uint256 amount1Out, address indexed to)",
        "function decimals() view returns (uint8)",
        "function symbol() view returns (string)"
      ]);

      freshMockContract.interface = {
        events: {
          'Transfer(address,address,uint256)': {
            name: 'Transfer',
            signature: 'Transfer(address,address,uint256)',
            inputs: [
              { name: 'from', type: 'address', indexed: true },
              { name: 'to', type: 'address', indexed: true },
              { name: 'value', type: 'uint256', indexed: false }
            ]
          },
          'Swap(address,uint256,uint256,uint256,uint256,address)': {
            name: 'Swap',
            signature: 'Swap(address,uint256,uint256,uint256,uint256,address)',
            inputs: [
              { name: 'sender', type: 'address', indexed: true },
              { name: 'amount0In', type: 'uint256', indexed: false },
              { name: 'amount1In', type: 'uint256', indexed: false },
              { name: 'amount0Out', type: 'uint256', indexed: false },
              { name: 'amount1Out', type: 'uint256', indexed: false },
              { name: 'to', type: 'address', indexed: true }
            ]
          }
        },
        parseLog: (log: any) => {
          if (log.topics[0] === ethers.utils.id('Transfer(address,address,uint256)')) {
            return {
              name: 'Transfer',
              signature: 'Transfer(address,address,uint256)',
              topic: ethers.utils.id('Transfer(address,address,uint256)'),
              args: {
                from: '0x' + '1'.repeat(40),
                to: '0x' + '2'.repeat(40),
                value: ethers.utils.parseEther('1.0')
              }
            };
          }
          if (log.topics[0] === ethers.utils.id('Swap(address,uint256,uint256,uint256,uint256,address)')) {
            return {
              name: 'Swap',
              signature: 'Swap(address,uint256,uint256,uint256,uint256,address)',
              topic: ethers.utils.id('Swap(address,uint256,uint256,uint256,uint256,address)'),
              args: {
                sender: '0x' + '1'.repeat(40),
                amount0In: ethers.utils.parseEther('1.0'),
                amount1In: ethers.utils.parseEther('0.0'),
                amount0Out: ethers.utils.parseEther('0.0'),
                amount1Out: ethers.utils.parseEther('2.0'),
                to: '0x' + '2'.repeat(40)
              }
            };
          }
          return null;
        }
      };

      testTradingViewService.contract = freshMockContract;
      testTradingViewService.tokenAddress = '0x4CE83Bdf77578f43988bFd81953072AFd59e32e6';

      // Mock findNearestBlock method
      testTradingViewService.findNearestBlock = sinon.stub().callsFake(async (left: number, right: number, targetTimestamp: number) => {
        // For testing, return block numbers that will match our mock events
        if (targetTimestamp < 1000002) {
          return 1000001;
        }
        return 1000002;
      });

      // Mock getSwapEvents method
      testTradingViewService.getSwapEvents = sinon.stub().callsFake(async (fromTimestamp: number, toTimestamp: number) => {
        const events = [];
        events.push({
          ...mockEvent,
          blockNumber: 1000001,
          logIndex: 0,
          getBlock: () => freshMockProvider.getBlock(1000001),
          getTransaction: () => freshMockProvider.getTransaction('0x' + '1'.repeat(64)),
          getTransactionReceipt: () => freshMockProvider.getTransactionReceipt('0x' + '1'.repeat(64))
        });
        events.push({
          ...mockSwapEvent,
          blockNumber: 1000002,
          logIndex: 1,
          getBlock: () => freshMockProvider.getBlock(1000002),
          getTransaction: () => freshMockProvider.getTransaction('0x' + '2'.repeat(64)),
          getTransactionReceipt: () => freshMockProvider.getTransactionReceipt('0x' + '2'.repeat(64))
        });
        return events;
      });

      // Replace the singleton instance with our test instance
      const originalService = (tradingViewService as any);
      (tradingViewService as any) = testTradingViewService;

      try {
        const response = await request(app)
          .get('/api/udf/history')
          .set('x-token-address', process.env.TOKEN_ADDRESS || '0x4CE83Bdf77578f43988bFd81953072AFd59e32e6')
          .query({ from, to, resolution });

        // Log the response for debugging
        console.log('History response:', response.body);

        expect(response.status).to.equal(200);
        expect(response.body).to.have.property('s', 'ok');
        expect(response.body).to.have.all.keys(['s', 't', 'c', 'o', 'h', 'l', 'v']);
      } finally {
        // Restore the original service
        (tradingViewService as any) = originalService;
      }
    });

    it('should handle empty events gracefully', async () => {
      const from = 1000000;  // This value triggers empty response
      const to = 1000100;
      const resolution = '1D';

      await request(app)
        .get('/api/udf/history')
        .set('x-token-address', process.env.TOKEN_ADDRESS || '0x4CE83Bdf77578f43988bFd81953072AFd59e32e6')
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
        .set('x-token-address', process.env.TOKEN_ADDRESS || '0x4CE83Bdf77578f43988bFd81953072AFd59e32e6')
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