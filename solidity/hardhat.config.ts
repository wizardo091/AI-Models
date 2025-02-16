import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";
import "@openzeppelin/hardhat-upgrades";
require("@nomicfoundation/hardhat-foundry");

import dotenv from "dotenv";
dotenv.config();

const config: HardhatUserConfig = {
  solidity: {
    version: "0.8.20",
    settings: {
      viaIR: true,
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
  etherscan: {
    apiKey: process.env.ETHERSCAN_API_KEY,
    customChains: [
      {
        network: "base_sepolia",
        chainId: 84532,
        urls: {
          apiURL: "https://api-sepolia.basescan.org/api",
          browserURL: "https://sepolia.basescan.org/",
        },
      },
    ],
  },
  networks: {
    base: {
      url: "https://mainnet.base.org",
      accounts: [
        process.env.DEPLOYER_PRIVATE_KEY || "",
        process.env.TREASURY_PRIVATE_KEY || "",
      ],
    },
    base_sepolia: {
      url: "https://sepolia.base.org",
      accounts: [
        process.env.DEPLOYER_PRIVATE_KEY || "",
        process.env.TREASURY_PRIVATE_KEY || "",
      ],
    },
  },
};

export default config;
