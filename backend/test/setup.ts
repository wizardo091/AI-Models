import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { config } from 'dotenv';
import logger from '../src/config/logger';

// Set up test environment variables
process.env.NODE_ENV = 'test';
process.env.BASE_MAINNET_RPC_URL = 'https://mainnet.base.org';
process.env.BASE_SEPOLIA_RPC_URL = 'https://sepolia.base.org';
process.env.TOKEN_ADDRESS = '0xB6B9fb37711de71BE13C7C108ca0dE1424eE4942';

// Suppress logging during tests unless explicitly needed
logger.transports.forEach((t: any) => (t.silent = true));

let mongoServer: MongoMemoryServer;

// Global test setup
export const setupTestDB = async () => {
  try {
    // Start in-memory MongoDB server
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    
    // Set the test MongoDB URI
    process.env.MONGO_URI_TEST = mongoUri;

    // Configure mongoose
    mongoose.set('strictQuery', true);
    
    // Connect to the in-memory database
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of 30s
      socketTimeoutMS: 5000,
    });

    console.log('Test database connected');
  } catch (error) {
    console.error('Database connection error:', error);
    throw error;
  }
};

// Global test cleanup
export const teardownTestDB = async () => {
  try {
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.dropDatabase();
      await mongoose.connection.close();
    }
    if (mongoServer) {
      await mongoServer.stop();
    }
    console.log('Test database cleaned and closed');
  } catch (error) {
    console.error('Database cleanup error:', error);
    throw error;
  }
};

// Reset database between tests
export const resetTestDB = async () => {
  try {
    if (mongoose.connection.readyState === 1) {
      const db = mongoose.connection.db;
      if (!db) {
        throw new Error('Database connection not initialized');
      }
      const collections = await db.collections();
      for (const collection of collections) {
        await collection.deleteMany({});
      }
    }
  } catch (error) {
    console.error('Database reset error:', error);
    throw error;
  }
};

// Optional: Add test data seeding helper
export const seedTestData = async () => {
  // Add your test data seeding logic here
  // Example:
  // await User.create({ ... });
  // await Token.create({ ... });
};

// Helper function to clear specific collections
export const clearCollections = async (...collectionNames: string[]) => {
  if (mongoose.connection.readyState !== 1) {
    await setupTestDB();
  }

  try {
    const promises = collectionNames.map(name => {
      const collection = mongoose.connection.collections[name];
      return collection ? collection.deleteMany({}) : Promise.resolve();
    });
    await Promise.all(promises);
  } catch (error) {
    console.error('Error clearing collections:', error);
    throw error;
  }
};

// Export commonly used test utilities
export const testUtils = {
  setupTestDB,
  teardownTestDB,
  resetTestDB,
  seedTestData,
  clearCollections,
  getMongoUri: () => mongoServer.getUri(),
}; 