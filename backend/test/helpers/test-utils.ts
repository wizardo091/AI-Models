import { Request, Response } from 'express';
import sinon from 'sinon';
import { ethers } from 'ethers';
import mongoose from 'mongoose';
import { IUser } from '../../src/models/user.model';

// Mock Request Creator
export const createMockRequest = (options: Partial<Request> = {}): Partial<Request> => {
  return {
    body: {},
    query: {},
    params: {},
    headers: {},
    ...options,
  };
};

// Mock Response Creator
export const createMockResponse = () => {
  const res: any = {};

  const jsonCalls: any[] = [];
  const statusCalls: any[] = [];
  const sendCalls: any[] = [];
  const nextCalls: any[] = [];

  res.json = function(body: any) {
    jsonCalls.push(body);
    return res;
  };

  res.status = function(code: number) {
    statusCalls.push(code);
    return res;
  };

  res.send = function(body: any) {
    sendCalls.push(body);
    return res;
  };

  // Add properties to track calls
  res.jsonCalls = jsonCalls;
  res.statusCalls = statusCalls;
  res.sendCalls = sendCalls;
  res.nextCalls = nextCalls;

  return res;
};

// Mock Next Function Creator
export const createMockNext = () => {
  const nextCalls: any[] = [];
  const next = function(error?: any) {
    nextCalls.push(error);
  };
  (next as any).calls = nextCalls;
  return next;
};

// Mock Next Function
export const mockNext = createMockNext();

// JWT Token Generator for Testing
export const generateTestToken = (payload: any): string => {
  // Implementation depends on your JWT setup
  return 'test-token';
};

// Mock Ethereum Provider
export const createMockProvider = () => {
  const mockProvider = {
    getBlock: sinon.stub().callsFake((blockNumber) => {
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
    }),
    getBlockNumber: sinon.stub().resolves(1000002),
    getLogs: sinon.stub(),
    getNetwork: sinon.stub().resolves({ chainId: 1 }),
    _isProvider: true,
    getTransaction: sinon.stub().callsFake((hash) => {
      return Promise.resolve({
        hash,
        blockNumber: 1000001,
        from: '0x' + '1'.repeat(40),
        to: '0x' + '2'.repeat(40),
        data: '0x',
        value: ethers.BigNumber.from(0),
        gasPrice: ethers.BigNumber.from(1000000000),
        gasLimit: ethers.BigNumber.from(21000)
      });
    }),
    getTransactionReceipt: sinon.stub().callsFake((hash) => {
      return Promise.resolve({
        status: 1,
        blockNumber: 1000001,
        blockHash: '0x' + '1'.repeat(64),
        transactionHash: hash,
        logs: [],
        gasUsed: ethers.BigNumber.from(21000),
        effectiveGasPrice: ethers.BigNumber.from(1000000000),
        cumulativeGasUsed: ethers.BigNumber.from(21000)
      });
    })
  };

  // Add provider methods to the mock events
  const mockEvents = [
    {
      blockNumber: 1000001,
      logIndex: 0,
      topics: [
        '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef',
        '0x000000000000000000000000' + '1'.repeat(40),
        '0x000000000000000000000000' + '2'.repeat(40)
      ],
      data: ethers.utils.defaultAbiCoder.encode(['uint256'], [ethers.utils.parseEther('1.0')]),
      provider: mockProvider,
      getBlock: function() {
        return this.provider.getBlock(this.blockNumber);
      },
      getTransaction: function() {
        return this.provider.getTransaction('0x' + '1'.repeat(64));
      },
      getTransactionReceipt: function() {
        return this.provider.getTransactionReceipt('0x' + '1'.repeat(64));
      }
    },
    {
      blockNumber: 1000002,
      logIndex: 1,
      topics: [
        '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef',
        '0x000000000000000000000000' + '2'.repeat(40),
        '0x000000000000000000000000' + '3'.repeat(40)
      ],
      data: ethers.utils.defaultAbiCoder.encode(['uint256'], [ethers.utils.parseEther('2.0')]),
      provider: mockProvider,
      getBlock: function() {
        return this.provider.getBlock(this.blockNumber);
      },
      getTransaction: function() {
        return this.provider.getTransaction('0x' + '2'.repeat(64));
      },
      getTransactionReceipt: function() {
        return this.provider.getTransactionReceipt('0x' + '2'.repeat(64));
      }
    }
  ];

  return {
    ...mockProvider,
    mockEvents
  };
};

// Mock Ethereum Contract
export const createMockContract = () => {
  const mockProvider = createMockProvider();
  const mockEvent = {
    blockNumber: 1000001,
    logIndex: 0,
    topics: [
      ethers.utils.id('Transfer(address,address,uint256)'),
      ethers.utils.hexZeroPad('0x' + '1'.repeat(40), 32),
      ethers.utils.hexZeroPad('0x' + '2'.repeat(40), 32)
    ],
    data: ethers.utils.defaultAbiCoder.encode(['uint256'], [ethers.utils.parseEther('1.0')]),
    getBlock: () => mockProvider.getBlock(1000001),
    getTransaction: () => mockProvider.getTransaction('0x' + '1'.repeat(64)),
    getTransactionReceipt: () => mockProvider.getTransactionReceipt('0x' + '1'.repeat(64)),
    address: '0x1234567890123456789012345678901234567890',
    args: {
      from: '0x' + '1'.repeat(40),
      to: '0x' + '2'.repeat(40),
      value: ethers.utils.parseEther('1.0')
    },
    event: 'Transfer',
    eventSignature: 'Transfer(address,address,uint256)',
    removeListener: () => {},
    getTransactionRequest: () => mockProvider.getTransaction('0x' + '1'.repeat(64)),
    decode: (data: string, topics: string[]) => ({
      args: {
        from: '0x' + '1'.repeat(40),
        to: '0x' + '2'.repeat(40),
        value: ethers.utils.parseEther('1.0')
      }
    }),
    transactionHash: '0x' + '1'.repeat(64),
    blockHash: '0x' + '2'.repeat(64),
    transactionIndex: 0,
    removed: false
  };

  const mockSwapEvent = {
    ...mockEvent,
    topics: [
      ethers.utils.id('Swap(address,uint256,uint256,uint256,uint256,address)'),
      ethers.utils.hexZeroPad('0x' + '1'.repeat(40), 32),
      ethers.utils.hexZeroPad('0x' + '2'.repeat(40), 32)
    ],
    data: ethers.utils.defaultAbiCoder.encode(
      ['uint256', 'uint256', 'uint256', 'uint256'],
      [
        ethers.utils.parseEther('1.0'),
        ethers.utils.parseEther('0.0'),
        ethers.utils.parseEther('0.0'),
        ethers.utils.parseEther('2.0')
      ]
    ),
    event: 'Swap',
    eventSignature: 'Swap(address,uint256,uint256,uint256,uint256,address)',
    args: {
      sender: '0x' + '1'.repeat(40),
      amount0In: ethers.utils.parseEther('1.0'),
      amount1In: ethers.utils.parseEther('0.0'),
      amount0Out: ethers.utils.parseEther('0.0'),
      amount1Out: ethers.utils.parseEther('2.0'),
      to: '0x' + '2'.repeat(40)
    }
  };

  return {
    filters: {
      Transfer: () => ({
        address: '0x1234567890123456789012345678901234567890',
        topics: [
          ethers.utils.id('Transfer(address,address,uint256)')
        ]
      }),
      Swap: () => ({
        address: '0x1234567890123456789012345678901234567890',
        topics: [
          ethers.utils.id('Swap(address,uint256,uint256,uint256,uint256,address)')
        ]
      })
    },
    queryFilter: (filter: any, fromBlock: number, toBlock: number) => {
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
    },
    provider: mockProvider,
    address: '0x1234567890123456789012345678901234567890',
    interface: {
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
    }
  };
};

// Test Data Generators
export const generateTestUser = (overrides = {}): Partial<IUser> => {
  const nonce = Math.floor(Math.random() * 1000000).toString();
  const walletAddress = '0x' + '1'.repeat(40);
  return {
    _id: new mongoose.Types.ObjectId(),
    walletAddress: walletAddress.toLowerCase(),
    nonce,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
};

export const generateTestTransaction = (overrides = {}) => ({
  hash: '0x' + '2'.repeat(64),
  from: '0x' + '1'.repeat(40),
  to: '0x' + '3'.repeat(40),
  value: ethers.utils.parseEther('1.0'),
  ...overrides,
});

// Test Event Data Generator
export const generateTestEvent = (overrides = {}) => ({
  blockNumber: Math.floor(Math.random() * 1000000),
  transactionHash: '0x' + '2'.repeat(64),
  args: {
    from: '0x' + '1'.repeat(40),
    to: '0x' + '3'.repeat(40),
    value: ethers.utils.parseEther('1.0'),
  },
  ...overrides,
});

// Async Test Helper
export const expectThrowsAsync = async (method: () => Promise<any>, errorMessage?: string) => {
  let error: Error | null = null;
  try {
    await method();
  } catch (err) {
    error = err as Error;
  }
  if (error === null) throw new Error('Expected async function to throw an error.');
  if (errorMessage) {
    if (error.message !== errorMessage)
      throw new Error(`Expected error message "${errorMessage}" but got "${error.message}"`);
  }
  return error;
};

// Clean up sinon stubs
export const cleanStubs = (...stubs: sinon.SinonStub[]) => {
  stubs.forEach(stub => {
    if (stub && typeof stub.restore === 'function') {
      stub.restore();
    }
  });
}; 