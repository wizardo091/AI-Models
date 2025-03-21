// Simple test script to verify BaseScan implementation
// Run with: node test-basescan.js

const axios = require('axios');
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables from backend/.env
dotenv.config({ path: path.resolve(__dirname, 'backend/.env') });

const baseScanApiKey = process.env.BASESCAN_API_KEY;
const sampleTokenAddress = '0x4CE83Bdf77578f43988bFd81953072AFd59e32e6'; // Sample token address from .env

async function testBaseScanAPI() {
  console.log('Testing BaseScan API integration');
  console.log('---------------------------------');
  
  if (!baseScanApiKey) {
    console.error('ERROR: BASESCAN_API_KEY is not set in the environment variables');
    process.exit(1);
  }

  console.log(`Using BaseScan API key: ${baseScanApiKey.substring(0, 5)}...${baseScanApiKey.substring(baseScanApiKey.length - 5)}`);
  console.log(`Testing with token address: ${sampleTokenAddress}`);

  try {
    console.log('\nRequesting token holder list from Etherscan V2 API...');
    const etherscanV2Url = 'https://api.etherscan.io/v2/api';
    const response = await axios.get(etherscanV2Url, {
      params: {
        chainid: 8453, // Base Mainnet
        module: 'token',
        action: 'tokenholderlist',
        contractaddress: sampleTokenAddress,
        apikey: baseScanApiKey,
        page: 1,
        offset: 10
      }
    });

    console.log(`API Response Status: ${response.status}`);
    console.log('Full Response:', JSON.stringify(response.data, null, 2));
    
    if (response.data.status === '1') {
      const holderCount = response.data.result ? response.data.result.length : 0;
      console.log(`✅ SUCCESS: Retrieved ${holderCount} token holders`);
      console.log('\nSample holders:');
      if (response.data.result && response.data.result.length > 0) {
        response.data.result.slice(0, 3).forEach((holder, index) => {
          console.log(`${index+1}. Address: ${holder.TokenHolderAddress}, Balance: ${holder.TokenHolderQuantity}`);
        });
      }
    } else {
      console.error(`❌ ERROR: API request failed - ${response.data.message}`);
      console.log('Full error response:', response.data);
    }
    
  } catch (error) {
    console.error('❌ ERROR: Failed to fetch data from Etherscan V2 API');
    console.error(error.message);
    if (error.response) {
      console.error('Response data:', error.response.data);
    }
  }
}

// Let's try with a different API endpoint to test our key is valid
async function testBaseScanBlockAPI() {
  console.log('\n\nTesting BaseScan Block API (Alternate Test)');
  console.log('------------------------------------------');
  
  try {
    const etherscanV2Url = 'https://api.etherscan.io/v2/api';
    const response = await axios.get(etherscanV2Url, {
      params: {
        chainid: 8453, // Base Mainnet
        module: 'block',
        action: 'getblocknobytime',
        timestamp: Math.floor(Date.now() / 1000), // Current timestamp
        closest: 'before',
        apikey: baseScanApiKey
      }
    });

    console.log('Block API Response:', JSON.stringify(response.data, null, 2));
    
    if (response.data.status === '1') {
      console.log(`✅ SUCCESS: BaseScan API key is valid. Current block number: ${response.data.result}`);
    } else {
      console.error(`❌ ERROR: API request failed - ${response.data.message}`);
    }
  } catch (error) {
    console.error('❌ ERROR: Failed to test block API');
    console.error(error.message);
  }
}

// Try with a known ERC20 token on Base
async function testWithKnownToken() {
  console.log('\n\nTesting with a known ERC20 token on Base');
  console.log('------------------------------------------');
  
  // Test with USDbC token on Base (a known token)
  const usdcAddress = '0xd9aAEc86B65D86f6A7B5B1b0c42FFA531710b6CA';
  
  try {
    const etherscanV2Url = 'https://api.etherscan.io/v2/api';
    const response = await axios.get(etherscanV2Url, {
      params: {
        chainid: 8453, // Base Mainnet
        module: 'token',
        action: 'tokenholderlist',
        contractaddress: usdcAddress,
        apikey: baseScanApiKey,
        page: 1,
        offset: 10
      }
    });

    console.log(`API Response Status for USDbC: ${response.status}`);
    
    if (response.data.status === '1') {
      const holderCount = response.data.result ? response.data.result.length : 0;
      console.log(`✅ SUCCESS: Retrieved ${holderCount} token holders for USDbC`);
      console.log('\nSample holders:');
      if (response.data.result && response.data.result.length > 0) {
        response.data.result.slice(0, 3).forEach((holder, index) => {
          console.log(`${index+1}. Address: ${holder.TokenHolderAddress}, Balance: ${holder.TokenHolderQuantity}`);
        });
      }
    } else {
      console.error(`❌ ERROR: API request failed - ${response.data.message}`);
      console.log('Full error response:', response.data);
    }
  } catch (error) {
    console.error('❌ ERROR: Failed to fetch data for USDbC');
    console.error(error.message);
  }
}

async function runAllTests() {
  await testBaseScanAPI();
  await testBaseScanBlockAPI();
  await testWithKnownToken();
}

runAllTests(); 