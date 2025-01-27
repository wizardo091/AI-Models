import mongoose from "mongoose";

interface IUser extends mongoose.Document {
  walletAddress: string;
  nonce: number;
}

const UserSchema = new mongoose.Schema<IUser>({
  walletAddress: { type: String, unique: true, required: true },
  nonce: {
    type: Number,
    required: true,
    default: () => Math.floor(Math.random() * 1000000),
  },
});

const User = mongoose.model<IUser>("User", UserSchema);
export default User;
