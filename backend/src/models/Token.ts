import mongoose from "mongoose";

interface IToken extends mongoose.Document {
  id: number;
  name: string;
  status: string;
  tokenAddress: string;
  description: string;
  lpAddress: string;
  symbol: string;
  holderCount: number;
  mcapInVirtual: number;
  socials: {
    x: string;
    TWITTER: string;
    VERIFIED_LINKS: {
      TWITTER: string;
    };
  };
  image: {
    id: number;
    url: string;
  };
}

const TokenSchema = new mongoose.Schema<IToken>({
  id: { type: Number, unique: true, required: true },
  name: { type: String, required: true },
  status: { type: String, required: true },
  tokenAddress: { type: String, required: true },
  description: { type: String, required: true },
  lpAddress: { type: String, required: true },
  symbol: { type: String, required: true },
  holderCount: { type: Number, required: true },
  mcapInVirtual: { type: Number, required: true },
  socials: {
    x: { type: String, required: true },
    TWITTER: { type: String, required: true },
    VERIFIED_LINKS: {
      TWITTER: { type: String, required: true },
    },
  },
  image: {
    id: { type: Number, required: true },
    url: { type: String, required: true },
  },
});

const Token = mongoose.model<IToken>("Token", TokenSchema);
export default Token;
