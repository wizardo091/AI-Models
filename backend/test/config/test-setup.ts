import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { config } from 'dotenv';

config(); // Load environment variables

before(async function() {
  // Add any global test setup here
});

after(async function() {
  // Add any global test cleanup here
}); 