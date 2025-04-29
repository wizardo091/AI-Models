/**
 * Environment configuration for the application
 * All environment variables should be defined in .env file
 * This file provides fallback values and type safety
 */
export const ENVS = {
  // Contract Addresses
  BONDING_CONTRACT_ADDRESS: process.env.NEXT_PUBLIC_BONDING_CONTRACT_ADDRESS || "0x98A27F70e867d77ad8647528Cb6dD3e17C465441",
  PACAAI_CONTRACT_ADDRESS: "0x8fAD3Ac01D9885e9B885b172b4A18D198811efde",
  ROUTER_CONTRACT_ADDRESS: "0x6aA0e6429433bEd65CA4df51e384dF9565af03B1",
  FACTORY_CONTRACT_ADDRESS: "0x49Cbad9953767aeF8239aAd7836382eE162A6740",
  USDC_CONTRACT_ADDRESS: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", // Base USDC
  WETH_CONTRACT_ADDRESS: "0x4200000000000000000000000000000000000006", // Base WETH

  // API Configuration
  // All API calls should go through the API routes
  API_URL: process.env.NEXT_PUBLIC_API_URL || "/api/proxy",
  PROJECT_ID: process.env.NEXT_PUBLIC_PROJECT_ID || "edf35e22421d4824a9b4a6459f24bf49",
  BASESCAN_API_KEY: process.env.NEXT_PUBLIC_BASESCAN_API_KEY || "",

  // Network Configuration
  BASE_RPC_URL: `https://api.etherscan.io/api?module=node&action=jsonrpc&chainid=8453&apikey=${process.env.NEXT_PUBLIC_BASESCAN_API_KEY}`,

  // Wallet Configuration
  WALLET_CONNECT_PROJECT_ID: process.env.NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID || "edf35e22421d4824a9b4a6459f24bf49",
} as const;

// Type for environment configuration
export type EnvConfig = typeof ENVS;

// Validate required environment variables
(() => {
  const required = [
    'NEXT_PUBLIC_BONDING_CONTRACT_ADDRESS',
    'NEXT_PUBLIC_PROJECT_ID',
    'NEXT_PUBLIC_BASE_RPC_URL',
    'NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID'
  ];

  if (typeof window === 'undefined') {
    for (const key of required) {
      if (!process.env[key]) {
        console.warn(`Warning: Required environment variable ${key} is not set`);
      }
    }
  }
})();
