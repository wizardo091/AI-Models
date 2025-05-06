/**
 * Environment configuration for the application
 * All environment variables should be defined in .env file
 * This file provides fallback values and type safety
 */
export const ENVS = {
  // Contract Addresses
  BONDING_CONTRACT_ADDRESS: process.env.NEXT_PUBLIC_BONDING_CONTRACT_ADDRESS,
  PACAAI_CONTRACT_ADDRESS: process.env.NEXT_PUBLIC_PACAAI_CONTRACT_ADDRESS,
  ROUTER_CONTRACT_ADDRESS: process.env.NEXT_PUBLIC_ROUTER_CONTRACT_ADDRESS,
  FACTORY_CONTRACT_ADDRESS: process.env.NEXT_PUBLIC_FACTORY_CONTRACT_ADDRESS,
  USDC_CONTRACT_ADDRESS: process.env.NEXT_PUBLIC_USDC_CONTRACT_ADDRESS, // Base USDC
  WETH_CONTRACT_ADDRESS: process.env.NEXT_PUBLIC_WETH_CONTRACT_ADDRESS, // Base WETH

  // API Configuration
  // All API calls should go through the API routes
  API_URL: process.env.NEXT_PUBLIC_API_URL || "/api/proxy",
  PROJECT_ID:
    process.env.NEXT_PUBLIC_PROJECT_ID || "edf35e22421d4824a9b4a6459f24bf49",
  BASESCAN_API_KEY: process.env.NEXT_PUBLIC_BASESCAN_API_KEY || "",

  // Network Configuration
  BASE_RPC_URL: `https://api.etherscan.io/api?module=node&action=jsonrpc&chainid=8453&apikey=${process.env.NEXT_PUBLIC_BASESCAN_API_KEY}`,

  // Wallet Configuration
  WALLET_CONNECT_PROJECT_ID:
    process.env.NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID ||
    "edf35e22421d4824a9b4a6459f24bf49",
} as const;

// Type for environment configuration
export type EnvConfig = typeof ENVS;

// Validate required environment variables
(() => {
  const required = [
    "NEXT_PUBLIC_BONDING_CONTRACT_ADDRESS",
    "NEXT_PUBLIC_PACAAI_CONTRACT_ADDRESS",
    "NEXT_PUBLIC_ROUTER_CONTRACT_ADDRESS",
    "NEXT_PUBLIC_FACTORY_CONTRACT_ADDRESS",
    "NEXT_PUBLIC_USDC_CONTRACT_ADDRESS",
    "NEXT_PUBLIC_WETH_CONTRACT_ADDRESS",
    "NEXT_PUBLIC_PROJECT_ID",
    "NEXT_PUBLIC_BASE_RPC_URL",
    "NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID",
  ];

  if (typeof window === "undefined") {
    for (const key of required) {
      if (!process.env[key]) {
        console.warn(
          `Warning: Required environment variable ${key} is not set`
        );
      }
    }
  }
})();
