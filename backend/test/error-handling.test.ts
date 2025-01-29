import request from 'supertest';
import { expect } from 'chai';
import app from '../src/server';
import Token from '../src/models/Token';
import User from '../src/models/User';
import axios from 'axios';
import sinon from 'sinon';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

before(async function() {
  this.timeout(60000);
  try {
    await mongoose.connect(process.env.MONGO_URI_TEST as string);
    console.log('Test database connected');
  } catch (error) {
    console.error('Database connection error:', error);
    throw error;
  }
});

after(async function() {
  try {
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.dropDatabase();
      await mongoose.connection.close();
      console.log('Test database cleaned and closed');
    }
  } catch (error) {
    console.error('Database cleanup error:', error);
    throw error;
  }
});

describe('Error Handling', () => {
  describe('Assets API', () => {
    beforeEach(async () => {
      // Clean up tokens collection using Mongoose
      await Token.deleteMany({});
    });

    it('should handle 404 for non-existent asset', async () => {
      const response = await request(app)
        .get('/api/assets/999999')
        .expect(404);

      expect(response.body).to.have.property('status', 'error');
      expect(response.body).to.have.property('message', 'Asset not found');
    });

    it('should handle invalid asset data', async () => {
      const response = await request(app)
        .post('/api/assets')
        .send({})
        .expect(400);

      expect(response.body).to.have.property('status', 'error');
      expect(response.body).to.have.property('message', 'Invalid asset data');
    });
  });

  describe('Auth API', () => {
    beforeEach(async () => {
      // Clean up users collection using Mongoose
      await User.deleteMany({});
      
      // Create test user using Mongoose
      await User.create({
        walletAddress: '0x1234567890123456789012345678901234567890',
        nonce: 123456
      });
    });

    it('should handle missing wallet address', async () => {
      const response = await request(app)
        .post('/api/auth/signup')
        .send({})
        .expect(400);

      expect(response.body).to.have.property('status', 'error');
      expect(response.body).to.have.property('message', 'Wallet address required');
    });

    it('should handle invalid signature format', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          walletAddress: '0x1234567890123456789012345678901234567890',
          signature: 'invalid-signature'
        })
        .expect(400);

      expect(response.body).to.have.property('status', 'error');
      expect(response.body).to.have.property('message', 'Invalid signature format');
    });
  });

  describe('HuggingFace API', () => {
    beforeEach(() => {
      // Mock axios to simulate API failure
      sinon.stub(axios, 'get').rejects(new Error('API Error'));
    });

    afterEach(() => {
      // Restore axios to normal behavior
      sinon.restore();
    });

    it('should handle external API errors', async () => {
      const response = await request(app)
        .get('/api/huggingface/model_data')
        .expect(500);

      expect(response.body).to.have.property('status', 'error');
      expect(response.body).to.have.property('message', 'Failed to fetch model data');
    });
  });
}); 