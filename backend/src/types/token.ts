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
