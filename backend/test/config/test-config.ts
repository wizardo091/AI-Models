import { config } from 'dotenv';

// Load environment variables
config();

export const TEST_CONFIG = {
  mongodb: {
    uri: process.env.MONGO_URI_TEST || 'mongodb://localhost:27017/test',
    options: {
      useNewUrlParser: true,
      useUnifiedTopology: true
    }
  },
  api: {
    baseUrl: process.env.API_BASE_URL || 'http://localhost:5000',
    timeout: 5000
  },
  auth: {
    jwtSecret: process.env.JWT_SECRET || 'test-secret',
    tokenExpiry: '1h'
  },
  huggingface: {
    apiUrl: 'https://huggingface.co',
    timeout: 10000
  }
}; 