/**
 * Environment configuration for the application
 * All environment variables should be defined in .env file
 * This file provides fallback values and type safety
 */

// Environment detection
const isProduction =
  process.env.NODE_ENV === "production" ||
  process.env.NEXT_PUBLIC_ENV === "PROD";

// Contract addresses for different environments
const CONTRACT_ADDRESSES = {
  TEST: {
    BONDING_CONTRACT_ADDRESS: "0x7Db6872Dd446Bf9590BBA758538cf1AB6F36b818",
    PACAAI_CONTRACT_ADDRESS: "0x1341F4787bA1a22fC1cD529217853a3eE1163112",
    ROUTER_CONTRACT_ADDRESS: "0xaa84bEE9952B595557bA71549F76D5149477a0D2",
    FACTORY_CONTRACT_ADDRESS: "0xA4ee225Ea635571b6289E2b6612E654DDce48eDC",
    TOKEN_SWAP_ROUTER_CONTRACT_ADDRESS:
      "0xb455343c9Dd0dFDa3D62d71f0Eb27D237C052606",
  },
  PROD: {
    BONDING_CONTRACT_ADDRESS: "0x1bc66e61b7Ce628Ffe7f1A8D285Ef6fB58F8699E",
    PACAAI_CONTRACT_ADDRESS: "0x3639E6f4C224eBd1BF6373C3D97917d33E0492BB",
    ROUTER_CONTRACT_ADDRESS: "0x2ef4F86D97218f52e7e790A67aE7eFB14396ee29",
    FACTORY_CONTRACT_ADDRESS: "0xCd9809f49a03da31feDf545Ae9a3e65cf1ddb355",
    TOKEN_SWAP_ROUTER_CONTRACT_ADDRESS:
      "0xb455343c9Dd0dFDa3D62d71f0Eb27D237C052606",
  },
};

// Select the appropriate environment addresses
const currentAddresses = isProduction
  ? CONTRACT_ADDRESSES.PROD
  : CONTRACT_ADDRESSES.TEST;

export const ENVS = {
  // Contract Addresses - Environment-based
  BONDING_CONTRACT_ADDRESS: currentAddresses.BONDING_CONTRACT_ADDRESS,
  PACAAI_CONTRACT_ADDRESS: currentAddresses.PACAAI_CONTRACT_ADDRESS,
  ROUTER_CONTRACT_ADDRESS: currentAddresses.ROUTER_CONTRACT_ADDRESS,
  FACTORY_CONTRACT_ADDRESS: currentAddresses.FACTORY_CONTRACT_ADDRESS,
  TOKEN_SWAP_ROUTER_CONTRACT_ADDRESS:
    currentAddresses.TOKEN_SWAP_ROUTER_CONTRACT_ADDRESS,
  USDC_CONTRACT_ADDRESS: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
  WETH_CONTRACT_ADDRESS: "0x4200000000000000000000000000000000000006",
  UNISWAP_ROUTER_ADDRESS: "0x4752ba5dbc23f44d87826276bf6fd6b1c372ad24",

  // API Configuration
  API_URL: process.env.NEXT_PUBLIC_API_URL || "",
  BASESCAN_API_KEY: process.env.NEXT_PUBLIC_BASESCAN_API_KEY || "",

  // Wallet Configuration
  WALLET_CONNECT_PROJECT_ID:
    process.env.NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID || "",

  // Environment info
  ENVIRONMENT: isProduction ? "PROD" : "TEST",
} as const;

// Type for environment configuration
export type EnvConfig = typeof ENVS;

// Validate required environment variables
(() => {
  const required = [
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

  // Log environment configuration for debugging
  console.log(`Running in ${ENVS.ENVIRONMENT} environment:`, {
    bondingContract: ENVS.BONDING_CONTRACT_ADDRESS,
    pacaAIContract: ENVS.PACAAI_CONTRACT_ADDRESS,
    routerContract: ENVS.ROUTER_CONTRACT_ADDRESS,
    factoryContract: ENVS.FACTORY_CONTRACT_ADDRESS,
    tokenswaprouterContract: ENVS.TOKEN_SWAP_ROUTER_CONTRACT_ADDRESS,
    environment: ENVS.ENVIRONMENT,
  });
})();
