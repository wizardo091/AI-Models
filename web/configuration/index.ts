/**
 * Environment configuration for the application
 * All environment variables should be defined in .env file
 * This file provides fallback values and type safety
 */
export const ENVS = {
  // Contract Addresses
  BONDING_CONTRACT_ADDRESS:
    process.env.NEXT_PUBLIC_BONDING_CONTRACT_ADDRESS ||
    "0x3D5a022D20ECD794Da7B4d95Fb768E624BF88102",
  PACAAI_CONTRACT_ADDRESS:
    process.env.NEXT_PUBLIC_PACAAI_CONTRACT_ADDRESS ||
    "0x1341F4787bA1a22fC1cD529217853a3eE1163112",
  ROUTER_CONTRACT_ADDRESS:
    process.env.NEXT_PUBLIC_ROUTER_CONTRACT_ADDRESS ||
    "0x61d30077cBE58008267Fd78fB0D8cE33e254e44c",
  FACTORY_CONTRACT_ADDRESS:
    process.env.NEXT_PUBLIC_FACTORY_CONTRACT_ADDRESS ||
    "0xfc7FE12A6B93C937192929cfc65B77FBD38ba686",
  USDC_CONTRACT_ADDRESS:
    process.env.NEXT_PUBLIC_USDC_CONTRACT_ADDRESS ||
    "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", // Base USDC
  WETH_CONTRACT_ADDRESS:
    process.env.NEXT_PUBLIC_WETH_CONTRACT_ADDRESS ||
    "0x4200000000000000000000000000000000000006", // Base WETH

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
