/**
 * Environment configuration for the application
 * All environment variables should be defined in .env file
 * This file provides fallback values and type safety
 */
export const ENVS = {
  // Contract Addresses
  BONDING_CONTRACT_ADDRESS:
    process.env.NEXT_PUBLIC_BONDING_CONTRACT_ADDRESS ||
    "0x7Db6872Dd446Bf9590BBA758538cf1AB6F36b818",
  PACAAI_CONTRACT_ADDRESS:
    process.env.NEXT_PUBLIC_PACAAI_CONTRACT_ADDRESS ||
    "0x1341F4787bA1a22fC1cD529217853a3eE1163112",
  ROUTER_CONTRACT_ADDRESS:
    process.env.NEXT_PUBLIC_ROUTER_CONTRACT_ADDRESS ||
    "0xaa84bEE9952B595557bA71549F76D5149477a0D2",
  FACTORY_CONTRACT_ADDRESS:
    process.env.NEXT_PUBLIC_FACTORY_CONTRACT_ADDRESS ||
    "0xA4ee225Ea635571b6289E2b6612E654DDce48eDC",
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
