import mongoose from "mongoose";

interface ITokenList extends mongoose.Document {
  Token: string;
  AgentToken: string;
  MarketCap: string;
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
  warningMessage: string;
  lastUpdated: Date;
  TotalSupply?: string;
  CirculatingSupply?: string;
}

const TokenListSchema = new mongoose.Schema<ITokenList>({
  Token: { type: String, required: true },
  AgentToken: { type: String, required: true },
  MarketCap: { type: String, required: true },
  hrChg24: { type: String, required: true },
  imgurl: { type: String, required: false },
  TVL: { type: String, required: true },
  volume24h: { type: String, required: true },
  Holders: { type: String, required: true },
  contractAddress: { type: String, required: true, unique: true, index: true },
  website: { type: String, required: false },
  isGraduated: { type: Boolean, required: true, default: false },
  graduationTime: { type: Number, required: true, default: 0 },
  priceInPaca: { type: String, required: false },
  priceInUSD: { type: String, required: false },
  verifiedAt: { type: Number, required: false },
  warningMessage: { type: String, required: false },
  lastUpdated: { type: Date, default: Date.now },
  TotalSupply: { type: String, required: false },
  CirculatingSupply: { type: String, required: false },
});

const TokenList = mongoose.model<ITokenList>("TokenList", TokenListSchema);

export default TokenList;
