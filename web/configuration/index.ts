/**
 * Environment configuration for the application
 * All environment variables should be defined in .env file
 * This file provides fallback values and type safety
 */
export const ENVS = {
  // Contract Addresses
  BONDING_CONTRACT_ADDRESS:
    process.env.NEXT_PUBLIC_BONDING_CONTRACT_ADDRESS ||
    "0x1bc66e61b7Ce628Ffe7f1A8D285Ef6fB58F8699E",
  PACAAI_CONTRACT_ADDRESS:
    process.env.NEXT_PUBLIC_PACAAI_CONTRACT_ADDRESS ||
    "0x3639E6f4C224eBd1BF6373C3D97917d33E0492BB",
  ROUTER_CONTRACT_ADDRESS:
    process.env.NEXT_PUBLIC_ROUTER_CONTRACT_ADDRESS ||
    "0x2ef4F86D97218f52e7e790A67aE7eFB14396ee29",
  FACTORY_CONTRACT_ADDRESS:
    process.env.NEXT_PUBLIC_FACTORY_CONTRACT_ADDRESS ||
    "0xCd9809f49a03da31feDf545Ae9a3e65cf1ddb355",
  USDC_CONTRACT_ADDRESS:
    process.env.NEXT_PUBLIC_USDC_CONTRACT_ADDRESS ||
    "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", // Base USDC
  WETH_CONTRACT_ADDRESS:
    process.env.NEXT_PUBLIC_WETH_CONTRACT_ADDRESS ||
    "0x4200000000000000000000000000000000000006", // Base WETH
  UNISWAP_ROUTER_ADDRESS:
    process.env.NEXT_PUBLIC_UNISWAP_ROUTER_ADDRESS ||
    "0x4752ba5dbc23f44d87826276bf6fd6b1c372ad24",

  // API Configuration
  API_URL: process.env.NEXT_PUBLIC_API_URL || "",
  BASESCAN_API_KEY: process.env.NEXT_PUBLIC_BASESCAN_API_KEY || "",

  // Wallet Configuration
  WALLET_CONNECT_PROJECT_ID:
    process.env.NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID || "",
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
    "NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID",
    "NEXT_PUBLIC_BASESCAN_API_KEY",
    "NEXT_PUBLIC_API_URL",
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
