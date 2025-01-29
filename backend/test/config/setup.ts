import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { describe, before, after } from 'mocha';

dotenv.config();

describe('Test Setup', () => {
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
}); 