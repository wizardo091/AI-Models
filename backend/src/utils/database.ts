import mongoose from 'mongoose';

const connectDB = async (uri: string) => {
  try {
    // Clear any existing connections
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }

    const options = {
      serverSelectionTimeoutMS: 30000, // Increase from 5000
      socketTimeoutMS: 45000,
      connectTimeoutMS: 30000,
      maxPoolSize: 10,
    };

    await mongoose.connect(uri, options);
    console.log('MongoDB Connected...');
  } catch (err) {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  }
};

export default connectDB;

export const closeDB = async () => {
  await mongoose.connection.close();
}; 