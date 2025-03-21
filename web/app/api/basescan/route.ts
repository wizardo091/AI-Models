import { NextResponse } from 'next/server';
import { ENVS } from '@/configuration';
import { createPublicClient, http, formatEther } from 'viem';
import { base } from 'viem/chains';
import Bonding from '@/abi/Bonding.json';

const BASESCAN_API_KEY = process.env.NEXT_PUBLIC_BASESCAN_API_KEY;
const BASESCAN_API_URL = 'https://api.basescan.org/api';

// Check if API key is available
if (!BASESCAN_API_KEY) {
  console.warn("BaseScan API key is not configured. Token holder data may be unavailable.");
}

// Initialize Viem client
const client = createPublicClient({
  chain: base,
  transport: http(ENVS.BASE_RPC_URL)
});

// Helper function to safely convert BigInt to string
const safeBigIntToString = (value: any) => {
  if (typeof value === 'bigint') {
    return value.toString();
  }
  return value;
};

// Helper function to make objects with BigInt serializable
const makeSerializable = (obj: any): any => {
  if (obj === null || obj === undefined) {
    return obj;
  }
  if (typeof obj === 'bigint') {
    return obj.toString();
  }
  if (Array.isArray(obj)) {
    return obj.map(makeSerializable);
  }
  if (typeof obj === 'object') {
    return Object.fromEntries(
      Object.entries(obj).map(([key, value]) => [key, makeSerializable(value)])
    );
  }
  return obj;
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tokenAddress = searchParams.get('tokenAddress');

  console.log('BaseScan API called with token address:', tokenAddress);
  console.log('Using Bonding contract address:', ENVS.BONDING_CONTRACT_ADDRESS);

  if (!tokenAddress) {
    return NextResponse.json({ error: 'Token address is required' }, { status: 400 });
  }

  try {
    // Verify we have the ABI
    if (!Bonding.abi) {
      throw new Error('Bonding ABI is not defined');
    }

    console.log('Fetching token data from Bonding contract...');
    let tokenInfo;
    try {
      tokenInfo = await client.readContract({
        address: ENVS.BONDING_CONTRACT_ADDRESS as `0x${string}`,
        abi: Bonding.abi,
        functionName: 'tokenInfo',
        args: [tokenAddress as `0x${string}`]
      });
      console.log('Raw token info from contract:', makeSerializable(tokenInfo));
    } catch (contractError) {
      console.error('Contract call error:', contractError);
      throw new Error(`Contract call failed: ${contractError instanceof Error ? contractError.message : 'Unknown contract error'}`);
    }

    if (!tokenInfo || !Array.isArray(tokenInfo)) {
      throw new Error(`Invalid token info response: ${JSON.stringify(makeSerializable(tokenInfo))}`);
    }

    // Extract the data we need from the array
    try {
      const [
        creator,
        token,
        pair,
        agentToken,
        data,
        description,
        cores,
        image,
        twitter,
        telegram,
        youtube,
        website,
        trading,
        tradingOnUniswap
      ] = tokenInfo;

      console.log('Extracted token data:', makeSerializable({ creator, token, pair, data }));

      if (!data || typeof data !== 'object') {
        throw new Error(`Invalid data structure in token info: ${JSON.stringify(makeSerializable(data))}`);
      }

      // Extract token data from the nested array
      const tokenData = data as any;
      const name = tokenData.name || '';
      const ticker = tokenData.ticker || '';
      const supply = tokenData.supply || BigInt(0);
      const price = tokenData.price || BigInt(0);
      const marketCap = tokenData.marketCap || BigInt(0);
      const liquidity = tokenData.liquidity || BigInt(0);
      const volume24H = tokenData.volume24H || BigInt(0);
      const prevPrice = tokenData.prevPrice || BigInt(0);

      console.log('Extracted token metrics:', {
        name,
        ticker,
        supply: safeBigIntToString(supply),
        price: safeBigIntToString(price),
        marketCap: safeBigIntToString(marketCap)
      });

      // Get holder count from BaseScan
      console.log('Fetching holder count from Etherscan V2 API...');
      let holderCount = 0;
      if (BASESCAN_API_KEY) {
        try {
          const etherscanV2Url = 'https://api.etherscan.io/v2/api';
          const url = new URL(etherscanV2Url);
          url.searchParams.set('chainid', '8453'); // Base Mainnet
          url.searchParams.set('module', 'token');
          url.searchParams.set('action', 'tokenholderlist');
          url.searchParams.set('contractaddress', tokenAddress);
          url.searchParams.set('apikey', BASESCAN_API_KEY);
          url.searchParams.set('page', '1');
          url.searchParams.set('offset', '100'); // Fetch up to 100 holders
          
          const holderCountResponse = await fetch(url.toString());
          
          if (holderCountResponse.ok) {
            const holderCountData = await holderCountResponse.json();
            console.log('Etherscan V2 API holder count response:', holderCountData);
            if (holderCountData.status === '1' && holderCountData.result) {
              holderCount = holderCountData.result.length;
            }
          } else {
            console.warn('Etherscan V2 API returned non-OK response:', holderCountResponse.status);
          }
        } catch (holderError) {
          console.warn('Error fetching holder count:', holderError);
          // Continue without holder count
        }
      } else {
        console.warn('BaseScan API key not available, skipping holder count fetch');
      }

      // Calculate price change
      const priceNum = Number(formatEther(price));
      const prevPriceNum = Number(formatEther(prevPrice));
      const priceChange = prevPriceNum > 0 ? ((priceNum - prevPriceNum) / prevPriceNum) * 100 : 0;

      const response = {
        success: true,
        data: {
          name,
          symbol: ticker,
          totalSupply: Number(formatEther(supply)),
          holderCount,
          price: priceNum,
          marketCap: Number(formatEther(marketCap)),
          volume24h: Number(formatEther(volume24H)),
          tvl: Number(formatEther(liquidity)),
          priceChange24h: priceChange,
        }
      };

      console.log('Sending response:', response);
      return NextResponse.json(response);
    } catch (dataError) {
      console.error('Error processing token data:', dataError);
      throw new Error(`Data processing error: ${dataError instanceof Error ? dataError.message : 'Unknown data error'}`);
    }
  } catch (error) {
    console.error('Error in BaseScan API:', error);
    return NextResponse.json(
      { 
        error: 'Failed to fetch token data',
        details: error instanceof Error ? error.message : 'Unknown error'
      }, 
      { status: 500 }
    );
  }
} 