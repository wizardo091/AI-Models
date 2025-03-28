export interface TokenInfo {
  Token: string;
  MarketCap: string;
  hrChg24: string;
  imgurl: string;
  TVL: string;
  Holders: string;
  contractAddress: string;
  website: string;
  isGraduated: boolean;
  graduationTime: number;
  isFallback?: boolean;
  fallbackCreatedAt?: number;
  needsRealData?: boolean;
  warningMessage?: string;
  verifiedAt?: number;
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

export interface GraduatedEvent {
  token: string;
  agentToken: string;
  blockNumber: number;
}
