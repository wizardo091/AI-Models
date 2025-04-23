import mongoose from "mongoose";
import { TokenInfo } from "../types/token";

// Document interface - extends TokenInfo with MongoDB Document features
export interface IToken extends TokenInfo, mongoose.Document {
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
  verifiedAt: number;
  warningMessage: string;
  lastUpdated: Date;
}

// Define schema separately from interface
const tokenSchema = new mongoose.Schema({
  Token: { type: String, required: true },
  MarketCap: { type: String, required: true },
  hrChg24: { type: String, required: true },
  imgurl: { type: String, required: false },
  TVL: { type: String, required: true },
  Holders: { type: String, required: true },
  contractAddress: { type: String, required: true, unique: true, index: true },
  website: { type: String, required: false },
  isGraduated: { type: Boolean, required: true, default: false },
  graduationTime: { type: Number, required: true, default: 0 },
  priceinPaca: { type: String, required: false },
  priceInUSD: { type: String, required: false },
  verifiedAt: { type: Number, required: false },
  warningMessage: { type: String, required: false },
  lastUpdated: { type: Date, default: Date.now },
});

const Token = mongoose.model<IToken>("TokenList", tokenSchema);

export default Token;
