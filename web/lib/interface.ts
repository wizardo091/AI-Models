export interface ITokenInfo {
  creator: string;
  token: string;
  pair: string;
  agentToken: string;
  data: {
    token: string;
    name: string;
    _name: string;
    ticker: string;
    supply: string;
    price: string;
    marketCap: string;
    liquidity: string;
    volume: string;
    volume24H: string;
    prevPrice: string;
    lastUpdated: string;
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
  [key: number]: any; // Allow numeric indexing
}

export interface IAuthorData {
  avatarUrl: string;
  fullname: string;
  name: string;
  type: string;
  isHf: boolean;
  isMod: boolean;
  isEnterprise: boolean;
  followerCount: number;
}

export interface IInferenceProvider {
  name: string;
  status: string;
}

export interface IModel {
  author: string;
  authorData: IAuthorData;
  downloads: number;
  gated: string;
  id: string;
  availableInferenceProviders: IInferenceProvider[];
  lastModified: string;
  likes: number;
  pipeline_tag: string;
  private: boolean;
  repoType: string;
  widgetOutputUrls: string[];
}
