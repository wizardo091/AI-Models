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
  return {
    getBlock: sinon.stub(),
    getBlockNumber: sinon.stub(),
    getLogs: sinon.stub(),
    getNetwork: sinon.stub().resolves({ chainId: 1 }),
  };
};

// Mock Ethereum Contract
export const createMockContract = () => {
  return {
    address: '0x1234567890123456789012345678901234567890',
    filters: {
      Transfer: sinon.stub(),
    },
    queryFilter: sinon.stub(),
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
  let error = null;
  try {
    await method();
  } catch (err) {
    error = err;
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