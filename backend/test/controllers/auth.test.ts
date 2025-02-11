import { expect } from 'chai';
import { Request, Response } from 'express';
import { ethers } from 'ethers';
import * as authController from '../../src/controllers/auth.controller';
import User from '../../src/models/user.model';
import { connectDB, closeDB, clearDB } from '../db';
import crypto from 'crypto';

describe('Auth Controller', () => {
  let wallet: ethers.Wallet;

  before(async () => {
    await connectDB();
    wallet = ethers.Wallet.createRandom();
  });

  after(async () => {
    await closeDB();
  });

  beforeEach(async () => {
    await clearDB();
  });

  describe('getNonce', () => {
    it('should create a new user with nonce if address does not exist', async () => {
      const req = {
        params: {
          walletAddress: wallet.address
        }
      };

      let jsonResponse: any = null;
      const res = {
        json: (data: any) => {
          jsonResponse = data;
        },
        status: (code: number) => res
      };

      await authController.getNonce(req as any, res as any);

      expect(jsonResponse).to.have.property('nonce');
      expect(jsonResponse.nonce).to.match(/^[a-f0-9]{64}$/);

      const user = await User.findOne({ walletAddress: wallet.address.toLowerCase() }).exec();
      expect(user).to.exist;
      expect(user?.walletAddress).to.equal(wallet.address.toLowerCase());
      expect(user?.nonce).to.match(/^[a-f0-9]{64}$/);
    });

    it('should update nonce for existing user', async () => {
      const user = await User.create({
        walletAddress: wallet.address.toLowerCase(),
        nonce: crypto.randomBytes(32).toString('hex')
      });

      const initialNonce = user.nonce;

      const req = {
        params: {
          walletAddress: wallet.address
        }
      };

      let jsonResponse: any = null;
      const res = {
        json: (data: any) => {
          jsonResponse = data;
        },
        status: (code: number) => res
      };

      await authController.getNonce(req as any, res as any);

      expect(jsonResponse).to.have.property('nonce');
      expect(jsonResponse.nonce).to.match(/^[a-f0-9]{64}$/);
      expect(jsonResponse.nonce).to.not.equal(initialNonce);

      const updatedUser = await User.findOne({ walletAddress: wallet.address.toLowerCase() }).exec();
      expect(updatedUser?.nonce).to.not.equal(initialNonce);
    });
  });

  describe('verifyAuth', () => {
    it('should verify valid signature and update nonce', async () => {
      const user = await User.create({
        walletAddress: wallet.address.toLowerCase(),
        nonce: crypto.randomBytes(32).toString('hex')
      });

      const signature = await wallet.signMessage(user.nonce);
      const initialNonce = user.nonce;

      const req = {
        body: {
          walletAddress: wallet.address,
          signature
        }
      };

      let jsonResponse: any = null;
      const res = {
        json: (data: any) => {
          jsonResponse = data;
        },
        status: (code: number) => res
      };

      await authController.verifyAuth(req as any, res as any);

      expect(jsonResponse).to.have.property('authenticated', true);
      expect(jsonResponse).to.have.property('message', 'Successfully authenticated');

      const updatedUser = await User.findOne({ walletAddress: wallet.address.toLowerCase() }).exec();
      expect(updatedUser?.nonce).to.not.equal(initialNonce);
    });

    it('should reject invalid signature', async () => {
      const user = await User.create({
        walletAddress: wallet.address.toLowerCase(),
        nonce: crypto.randomBytes(32).toString('hex')
      });

      const invalidWallet = ethers.Wallet.createRandom();
      const signature = await invalidWallet.signMessage(user.nonce);

      const req = {
        body: {
          walletAddress: wallet.address,
          signature
        }
      };

      let statusCode: number = 0;
      let jsonResponse: any = null;
      const res = {
        status: (code: number) => {
          statusCode = code;
          return res;
        },
        json: (data: any) => {
          jsonResponse = data;
        }
      };

      await authController.verifyAuth(req as any, res as any);

      expect(statusCode).to.equal(401);
      expect(jsonResponse).to.have.property('error', 'Invalid signature');
    });

    it('should handle non-existent user', async () => {
      const req = {
        body: {
          walletAddress: wallet.address,
          signature: '0x1234'
        }
      };

      let statusCode: number = 0;
      let jsonResponse: any = null;
      const res = {
        status: (code: number) => {
          statusCode = code;
          return res;
        },
        json: (data: any) => {
          jsonResponse = data;
        }
      };

      await authController.verifyAuth(req as any, res as any);

      expect(statusCode).to.equal(404);
      expect(jsonResponse).to.have.property('error', 'User not found');
    });
  });
}); 