import mongoose from "mongoose";

interface IPriceBar {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface IPriceHistory extends mongoose.Document {
  tokenAddress: string;
  resolution: string;
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  updatedAt: Date;
}

const PriceHistorySchema = new mongoose.Schema<IPriceHistory>({
  tokenAddress: { type: String, required: true },
  resolution: { type: String, required: true },
  timestamp: { type: Number, required: true },
  open: { type: Number, required: true },
  high: { type: Number, required: true },
  low: { type: Number, required: true },
  close: { type: Number, required: true },
  volume: { type: Number, required: true, default: 0 },
  updatedAt: { type: Date, default: Date.now },
});

// Compound index for efficient time-range queries
PriceHistorySchema.index(
  { tokenAddress: 1, resolution: 1, timestamp: 1 },
  { unique: true }
);

// Additional index for timestamp-only queries if needed
PriceHistorySchema.index({ timestamp: 1 });

const PriceHistory = mongoose.model<IPriceHistory>(
  "PriceHistory",
  PriceHistorySchema
);

export default PriceHistory;
