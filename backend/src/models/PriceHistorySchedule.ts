import mongoose, { Document, Schema } from "mongoose";
import { RESOLUTIONS } from "../utils/HistoryUpdate";

export interface IPriceHistorySchedule extends Document {
  tokenAddress: string;
  resolution: string;
  nextRunTime: Date;
  interval: number; // in seconds
  enabled: boolean;
  lastRunTime?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const PriceHistoryScheduleSchema = new Schema<IPriceHistorySchedule>(
  {
    tokenAddress: {
      type: String,
      required: true,
      index: true,
    },
    resolution: {
      type: String,
      required: true,
      enum: RESOLUTIONS,
    },
    nextRunTime: {
      type: Date,
      required: true,
      index: true,
    },
    interval: {
      type: Number,
      required: true,
    },
    enabled: {
      type: Boolean,
      default: true,
    },
    lastRunTime: {
      type: Date,
    },
  },
  {
    timestamps: true,
    collection: "priceHistorySchedules",
  }
);

// Create a compound index for tokenAddress and resolution
PriceHistoryScheduleSchema.index(
  { tokenAddress: 1, resolution: 1 },
  { unique: true }
);

const PriceHistorySchedule = mongoose.model<IPriceHistorySchedule>(
  "PriceHistorySchedule",
  PriceHistoryScheduleSchema
);

export default PriceHistorySchedule;
