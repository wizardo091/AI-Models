import { testUtils } from './setup';

describe('Test Suite', () => {
  before(async function() {
    this.timeout(60000); // 60 second timeout for setup
    await testUtils.setupTestDB();
  });

  after(async () => {
    await testUtils.teardownTestDB();
  });

  beforeEach(async () => {
    await testUtils.resetTestDB();
  });
}); 