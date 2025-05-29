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
  tokenAge: number; // Age in days
  createdAt: Date;
  updatedAt: Date;
}

const TokenSchema = new mongoose.Schema<IToken>(
  {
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
    tokenAge: { type: Number, default: 0 }, // Age in days
  },
  {
    timestamps: true, // This automatically adds createdAt and updatedAt fields
  }
);

// Virtual field to calculate tokenAge based on createdAt
TokenSchema.virtual("calculatedTokenAge").get(function () {
  if (this.createdAt) {
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - this.createdAt.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  }
  return 0;
});

// Pre-save middleware to update tokenAge
TokenSchema.pre("save", function (next) {
  if (this.createdAt) {
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - this.createdAt.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    this.tokenAge = diffDays;
  }
  next();
});

const Token = mongoose.model<IToken>("Token", TokenSchema);
export default Token;
