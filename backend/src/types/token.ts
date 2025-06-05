import { BigNumber } from "ethers";

export interface TokenInfo {
  Token: string;
  AgentToken: string;
  MarketCap: string;
  TotalSupply: string;
  CirculatingSupply: string;
  hrChg24: string;
  imgurl: string;
  TVL: string;
  volume24h: string;
  Holders: string;
  contractAddress: string;
  website: string;
  isGraduated: boolean;
  graduationTime: number;
  priceInPaca: string;
  priceInUSD: string;
  verifiedAt: number;
  warningMessage?: string;
  tokenAge?: number; // Age in days
}

export interface ITokenContractInfo {
  name: string;
  marketCap: string;
  price: string;
  prevPrice: string;
  liquidity: string;
  token: string;
  website: string;
}

export interface ContractTokenInfo {
  creator: string;
  token: string;
  agentToken: string;
  pair: string;
  data: {
    token: string;
    name: string;
    _name: string;
    ticker: string;
    supply: BigNumber;
    price: BigNumber;
    marketCap: BigNumber;
    liquidity: BigNumber;
    volume: BigNumber;
    volume24H: BigNumber;
    prevPrice: BigNumber;
    lastUpdated: BigNumber;
  };
  description: string;
  cores: number[];
  image: string;
  twitter: string;
  telegram: string;
  youtube: string;
  website: string;
  trading: boolean;
  tradingOnUniswap: boolean;
  launchTimestamp: BigNumber;
}
