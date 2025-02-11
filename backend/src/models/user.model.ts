import mongoose, { Document, Schema, Model } from 'mongoose';
import crypto from 'crypto';

export interface IUser extends Document {
  walletAddress: string;
  nonce: string;
  createdAt: Date;
  updatedAt: Date;
  updateNonce(): Promise<IUser>;
}

interface IUserModel extends Model<IUser> {
  createWithNonce(data: { walletAddress: string, nonce?: string }): Promise<Document<unknown, {}, IUser> & IUser & Required<{ _id: unknown }> & { __v: number }>;
}

interface ValidatorProps {
  value: string;
}

const userSchema = new Schema<IUser, IUserModel>({
  walletAddress: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    validate: {
      validator: (v: string) => /^0x[a-fA-F0-9]{40}$/.test(v),
      message: (props: ValidatorProps) => `${props.value} is not a valid Ethereum address`
    }
  },
  nonce: {
    type: String,
    required: true,
    default: () => crypto.randomBytes(32).toString('hex'),
    validate: {
      validator: function(v: any) {
        if (typeof v === 'string') {
          return /^[a-f0-9]{64}$/.test(v);
        }
        return false;
      },
      message: (props: ValidatorProps) => `${props.value} is not a valid nonce`
    }
  }
}, {
  timestamps: true,
  toJSON: {
    transform: function(doc, ret) {
      delete ret.__v;
      return ret;
    }
  },
  strict: true,
  strictQuery: true
});

// Add a method to update the nonce
userSchema.methods.updateNonce = async function() {
  this.nonce = crypto.randomBytes(32).toString('hex');
  return this.save();
};

// Add a static method to create a user with a nonce
userSchema.statics.createWithNonce = async function(data: { walletAddress: string, nonce?: string }) {
  const nonce = data.nonce || crypto.randomBytes(32).toString('hex');
  return this.create({
    ...data,
    nonce: nonce
  });
};

// Clear any existing models to prevent schema conflicts
Object.keys(mongoose.models).forEach(key => {
  delete mongoose.models[key];
});

// Create and export the model
const User = mongoose.model<IUser, IUserModel>('User', userSchema);

export default User; 