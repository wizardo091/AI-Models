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
  priceInPaca: string;
  priceInUSD: string;
  verifiedAt?: number;
  warningMessage?: string;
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
