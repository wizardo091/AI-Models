const { ethers } = require('ethers');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

async function checkTokens() {
  try {
    console.log('RPC_URL:', process.env.RPC_URL);
    console.log('BONDING_CONTRACT_ADDRESS:', process.env.BONDING_CONTRACT_ADDRESS);
    
    const provider = new ethers.providers.JsonRpcProvider(process.env.RPC_URL);
    
    // First, let's check how many tokens we have using tokenInfos array
    const tokenInfosAbi = ['function tokenInfos(uint256) view returns (address)'];
    const contract = new ethers.Contract(process.env.BONDING_CONTRACT_ADDRESS, tokenInfosAbi, provider);
    
    console.log('Contract instance created');
    
    // Try to get tokens at different indices
    const tokenAddresses = [];
    try {
      for (let i = 0; i < 10; i++) {
        try {
          const tokenAddress = await contract.tokenInfos(i);
          console.log(`Token at index ${i}:`, tokenAddress);
          tokenAddresses.push(tokenAddress);
        } catch (error) {
          console.log(`No token at index ${i}`);
          break;
        }
      }
      
      // Now let's get info for each token using the tokenInfo mapping
      if (tokenAddresses.length > 0) {
        // The tokenInfo function takes a token address and returns a Token struct
        const tokenInfoAbi = [`function tokenInfo(address) view returns (
          address creator,
          address token,
          address pair,
          address agentToken,
          tuple(
            address token,
            string name,
            string _name,
            string ticker,
            uint256 supply,
            uint256 price,
            uint256 marketCap,
            uint256 liquidity,
            uint256 volume,
            uint256 volume24H,
            uint256 prevPrice,
            uint256 lastUpdated
          ) data,
          string description,
          uint8[] cores,
          string image,
          string twitter,
          string telegram,
          string youtube,
          string website,
          bool trading,
          bool tradingOnUniswap
        )`];
        
        const infoContract = new ethers.Contract(process.env.BONDING_CONTRACT_ADDRESS, tokenInfoAbi, provider);
        
        for (const tokenAddress of tokenAddresses) {
          try {
            console.log(`\nGetting info for token: ${tokenAddress}`);
            const info = await infoContract.tokenInfo(tokenAddress);
            console.log('Token info:');
            console.log('- Creator:', info.creator);
            console.log('- Token:', info.token);
            console.log('- Pair:', info.pair);
            console.log('- Agent Token:', info.agentToken);
            console.log('- Data:');
            console.log('  - Name:', info.data.name);
            console.log('  - _Name:', info.data._name);
            console.log('  - Ticker:', info.data.ticker);
            console.log('  - Supply:', info.data.supply.toString());
            console.log('  - Price:', info.data.price.toString());
            console.log('  - Market Cap:', info.data.marketCap.toString());
            console.log('  - Liquidity:', info.data.liquidity.toString());
            console.log('  - Volume:', info.data.volume.toString());
            console.log('  - Volume 24H:', info.data.volume24H.toString());
            console.log('- Description:', info.description);
            console.log('- Website:', info.website);
            console.log('- Trading:', info.trading);
            console.log('- Trading on Uniswap:', info.tradingOnUniswap);
          } catch (error) {
            console.error(`Error getting token info for ${tokenAddress}:`, error.message);
          }
        }
      }
    } catch (error) {
      console.error('Error calling contract:', error.message);
    }
  } catch (error) {
    console.error('Error:', error);
  }
}

checkTokens(); 