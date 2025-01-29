import { connectDB, closeDB } from './utils/db';

before(async function() {
  this.timeout(60000);
  await connectDB();
});

after(async function() {
  this.timeout(30000);
  await closeDB();
}); 