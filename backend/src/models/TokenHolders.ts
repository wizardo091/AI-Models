import mongoose from "mongoose";

const TokenHolderSchema = new mongoose.Schema({
  tokenAddress: { type: String, required: true, unique: true, index: true },
  holders: [
    {
      TokenHolderAddress: String,
      TokenHolderQuantity: String,
    },
  ],
  updatedAt: { type: Date, default: Date.now },
});

export default mongoose.model("TokenHolders", TokenHolderSchema);
