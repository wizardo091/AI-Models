const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');

// Load environment variables
dotenv.config();

// Set up logging
const logFile = path.join(__dirname, 'logs', 'token-service-test.log');
const logDir = path.dirname(logFile);
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

// Ensure cache directory exists
const cacheDir = path.join(__dirname, 'cache');
if (!fs.existsSync(cacheDir)) {
  try {
    fs.mkdirSync(cacheDir, { recursive: true });
    console.log(`Created cache directory: ${cacheDir}`);
  } catch (dirError) {
    console.error(`Failed to create cache directory: ${dirError.message}`);
  }
}

function log(message) {
  const timestamp = new Date().toISOString();
  const logMessage = `${timestamp} - ${message}\n`;
  console.log(logMessage.trim());
  fs.appendFileSync(logFile, logMessage);
}

// Import the token service (will be loaded after transpilation)
async function runTest() {
  try {
    log('Starting token service test...');
    
    // First, build the TypeScript code
    log('Building TypeScript code...');
    require('child_process').execSync('npm run build', { stdio: 'inherit' });
    
    // Now import the built token service
    log('Importing token service...');
    const tokenService = require('./dist/backend/src/services/tokenService').default;
    
    // Test 1: First call to getAllTokens (should fetch and cache)
    log('Test 1: First call to getAllTokens...');
    console.time('First call');
    const tokens1 = await tokenService.getAllTokens();
    console.timeEnd('First call');
    log(`Retrieved ${tokens1.length} tokens on first call`);
    
    // Test 2: Second call to getAllTokens (should use cache)
    log('Test 2: Second call to getAllTokens (should use cache)...');
    console.time('Second call');
    const tokens2 = await tokenService.getAllTokens();
    console.timeEnd('Second call');
    log(`Retrieved ${tokens2.length} tokens on second call`);
    
    // Test 3: Wait longer to allow background updates to complete
    log('Test 3: Waiting 30 seconds to allow background updates to complete...');
    await new Promise(resolve => setTimeout(resolve, 30000));
    console.time('Third call');
    const tokens3 = await tokenService.getAllTokens();
    console.timeEnd('Third call');
    log(`Retrieved ${tokens3.length} tokens on third call`);
    
    // Test 4: Wait even longer to ensure all tokens are processed
    log('Test 4: Waiting another 30 seconds to ensure all tokens are processed...');
    await new Promise(resolve => setTimeout(resolve, 30000));
    console.time('Fourth call');
    const tokens4 = await tokenService.getAllTokens();
    console.timeEnd('Fourth call');
    log(`Retrieved ${tokens4.length} tokens on fourth call`);
    
    // Test 5: Test fallback token creation for financial data verification
    log('Test 5: Testing fallback token creation for financial data verification...');
    // Access the private method using a workaround
    const tokenServiceInstance = tokenService;
    // Create a fake token address that doesn't exist
    const fakeTokenAddress = '0x1111111111111111111111111111111111111111';
    
    // Use reflection to access the private method
    const createFallbackToken = tokenServiceInstance.__proto__.constructor.prototype.createFallbackToken;
    if (typeof createFallbackToken === 'function') {
      const fallbackToken = createFallbackToken.call(tokenServiceInstance, fakeTokenAddress);
      log(`Created fallback token: ${JSON.stringify(fallbackToken, null, 2)}`);
      
      // Verify the fallback token has the required properties
      log(`Fallback token verification:`);
      log(`- Token starts with PENDING: ${fallbackToken.Token.startsWith('PENDING')}`);
      log(`- MarketCap is PENDING: ${fallbackToken.MarketCap === 'PENDING'}`);
      log(`- Has warning message: ${!!fallbackToken.warningMessage}`);
      log(`- Is marked as fallback: ${fallbackToken.isFallback === true}`);
      log(`- Needs real data: ${fallbackToken.needsRealData === true}`);
    } else {
      log('Could not access createFallbackToken method for testing');
    }
    
    // Check if cache files were created
    const distCacheDir = path.join(__dirname, 'dist', 'cache');
    
    log(`Checking cache directory: ${cacheDir}`);
    log(`Absolute path: ${path.resolve(cacheDir)}`);
    
    // Check if the cache directory exists in the dist folder
    if (fs.existsSync(distCacheDir)) {
      log(`Found cache directory in dist: ${distCacheDir}`);
      const distFiles = fs.readdirSync(distCacheDir);
      log(`Dist cache directory contains ${distFiles.length} files: ${distFiles.join(', ')}`);
      
      // Read the token addresses file to see how many tokens were discovered
      const addressesFile = path.join(distCacheDir, 'token_addresses.json');
      if (fs.existsSync(addressesFile)) {
        const addressesData = JSON.parse(fs.readFileSync(addressesFile, 'utf8'));
        log(`Token addresses file contains ${addressesData.addresses.length} addresses`);
        log(`Last processed index: ${addressesData.lastIndex}`);
      }
      
      // Read the tokens file to see how many tokens were processed
      const tokensFile = path.join(distCacheDir, 'tokens.json');
      if (fs.existsSync(tokensFile)) {
        const tokensData = JSON.parse(fs.readFileSync(tokensFile, 'utf8'));
        log(`Tokens file contains ${tokensData.tokens.length} tokens`);
        log(`Last fetch time: ${new Date(tokensData.timestamp).toISOString()}`);
        
        // Check for fallback tokens
        const fallbackTokens = tokensData.tokens.filter(token => token.Token.startsWith('Token-'));
        log(`Found ${fallbackTokens.length} fallback tokens`);
      }
    } else if (fs.existsSync(cacheDir)) {
      const files = fs.readdirSync(cacheDir);
      log(`Cache directory contains ${files.length} files: ${files.join(', ')}`);
      
      // Read the token addresses file to see how many tokens were discovered
      const addressesFile = path.join(cacheDir, 'token_addresses.json');
      if (fs.existsSync(addressesFile)) {
        const addressesData = JSON.parse(fs.readFileSync(addressesFile, 'utf8'));
        log(`Token addresses file contains ${addressesData.addresses.length} addresses`);
        log(`Last processed index: ${addressesData.lastIndex}`);
      }
      
      // Read the tokens file to see how many tokens were processed
      const tokensFile = path.join(cacheDir, 'tokens.json');
      if (fs.existsSync(tokensFile)) {
        const tokensData = JSON.parse(fs.readFileSync(tokensFile, 'utf8'));
        log(`Tokens file contains ${tokensData.tokens.length} tokens`);
        log(`Last fetch time: ${new Date(tokensData.timestamp).toISOString()}`);
        
        // Check for fallback tokens
        const fallbackTokens = tokensData.tokens.filter(token => token.Token.startsWith('Token-'));
        log(`Found ${fallbackTokens.length} fallback tokens`);
      }
    } else {
      log('Cache directory does not exist');
    }
    
    log('Token service test completed successfully');

    // Test 6: Verify that getAllTokens properly prioritizes real tokens over fallback tokens
    console.log('- Test 6: Verifying that getAllTokens properly prioritizes real tokens over fallback tokens...');
    
    // Create a fallback token
    const fallbackToken = {
      Token: "PENDING: 0x4444...4444",
      MarketCap: "PENDING",
      hrChg24: "PENDING",
      imgurl: "",
      TVL: "PENDING",
      Holders: "PENDING",
      contractAddress: "0x4444444444444444444444444444444444444444",
      website: "",
      isGraduated: false,
      isFallback: true,
      fallbackCreatedAt: Date.now(),
      needsRealData: true,
      warningMessage: "Financial data pending verification. Do not make investment decisions based on this information."
    };
    
    // Add the fallback token to the cache
    console.log('- Adding a fallback token to the cache');
    tokenService.cachedTokens.push(fallbackToken);
    
    // Get all tokens from the service
    const allTokens = await tokenService.getAllTokens();
    
    // Check if there are any fallback tokens
    const fallbackTokensInResults = allTokens.filter(token => token.isFallback === true || token.Token.startsWith('PENDING'));
    const realTokensInResults = allTokens.filter(token => !token.isFallback && !token.Token.startsWith('PENDING'));
    
    console.log(`- Retrieved ${allTokens.length} tokens (${realTokensInResults.length} real, ${fallbackTokensInResults.length} fallback)`);
    
    // If we have both real and fallback tokens, check if real tokens come first
    if (realTokensInResults.length > 0 && fallbackTokensInResults.length > 0) {
      // Find the index of the first fallback token
      const firstFallbackIndex = allTokens.findIndex(token => token.isFallback === true || token.Token.startsWith('PENDING'));
      
      // Find the index of the last real token
      const lastRealIndex = allTokens.length - 1 - [...allTokens].reverse().findIndex(token => 
        !token.isFallback && !token.Token.startsWith('PENDING')
      );
      
      console.log(`- First fallback token at index: ${firstFallbackIndex}`);
      console.log(`- Last real token at index: ${lastRealIndex}`);
      
      if (firstFallbackIndex > lastRealIndex || firstFallbackIndex === -1) {
        console.log('- PASS: Real tokens are prioritized over fallback tokens');
      } else {
        console.log('- FAIL: Real tokens are not properly prioritized over fallback tokens');
      }
    } else {
      console.log('- SKIP: Not enough token types to verify prioritization');
    }
    
    // Remove the fallback token from the cache to clean up
    console.log('- Removing the fallback token from the cache');
    tokenService.cachedTokens = tokenService.cachedTokens.filter(token => 
      token.contractAddress !== "0x4444444444444444444444444444444444444444"
    );
  } catch (error) {
    log(`Error during test: ${error.message}`);
    log(error.stack);
  }
}

runTest(); 