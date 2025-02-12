import mongoose, { ConnectOptions } from 'mongoose';
import { config } from 'dotenv';

// Load environment variables
config();

const TEST_MONGODB_URI = process.env.TEST_MONGODB_URI || 'mongodb://localhost:27017/test';

export const connectDB = async (): Promise<void> => {
  try {
    // Configure mongoose
    mongoose.set('strictQuery', true);
    mongoose.set('strict', true);
    
    // Connect to the in-memory database
    await mongoose.connect(TEST_MONGODB_URI);
  } catch (error) {
    console.error('MongoDB connection error:', error);
    throw error;
  }
};

export const closeDB = async (): Promise<void> => {
  try {
    await mongoose.connection.close();
  } catch (error) {
    console.error('MongoDB disconnection error:', error);
    throw error;
  }
};

export const clearDB = async (): Promise<void> => {
  if (mongoose.connection.readyState === 0) {
    await connectDB();
  }
  
  try {
    const db = mongoose.connection.db;
    if (!db) {
      throw new Error('Database connection not initialized');
    }
    const collections = await db.collections();
    for (const collection of collections) {
      await collection.deleteMany({});
    }
  } catch (error) {
    console.error('Error clearing database:', error);
    throw error;
  }
}; 