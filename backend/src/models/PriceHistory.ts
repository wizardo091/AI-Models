import mongoose from "mongoose";

interface IPricePoint {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface IPriceHistory extends mongoose.Document {
  tokenAddress: string;
  isVirtual: boolean;
  resolution: string;
  pricePoints: IPricePoint[];
  historyData: any;

  updatedAt: Date;
}

const PricePointSchema = new mongoose.Schema<IPricePoint>({
  timestamp: { type: Number, required: true },
  open: { type: Number, required: true },
  high: { type: Number, required: true },
  low: { type: Number, required: true },
  close: { type: Number, required: true },
  volume: { type: Number, required: true, default: 0 },
});

const PriceHistorySchema = new mongoose.Schema<IPriceHistory>({
  tokenAddress: { type: String, required: true },
  isVirtual: { type: Boolean, required: true, default: true },
  resolution: { type: String, required: true },
  pricePoints: [PricePointSchema],
  historyData: { type: Object, required: true },

  updatedAt: { type: Date, default: Date.now },
});

// Compound index for efficient querying
PriceHistorySchema.index(
  { tokenAddress: 1, resolution: 1, isVirtual: 1 },
  { unique: true }
);

const PriceHistory = mongoose.model<IPriceHistory>(
  "PriceHistory",
  PriceHistorySchema
);

export default PriceHistory;
