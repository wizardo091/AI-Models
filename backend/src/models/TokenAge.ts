import mongoose from "mongoose";

interface ITokenAge extends mongoose.Document {
  ticker: string;
  tokenAddress: string;
  creationDate: Date;
}

const TokenAgeSchema = new mongoose.Schema<ITokenAge>({
  ticker: { type: String, required: true },
  tokenAddress: { type: String, required: true, unique: true, index: true },
  creationDate: { type: Date, required: true, default: Date.now },
});

const TokenAge = mongoose.model<ITokenAge>("TokenAge", TokenAgeSchema);

export default TokenAge;
