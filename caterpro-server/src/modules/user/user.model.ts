import { model, Schema, Types } from "mongoose";

/**
 * সিস্টেমে অনুমোদিত ইউজার রোলের টাইপ।
 */
export type UserRole = "customer" | "manager" | "admin";

/**
 * ইউজার প্রোফাইলের টাইপস্ক্রিপ্ট ইন্টারফেস:
 * BetterAuth পরিচালিত user কালেকশনের ডকুমেন্টের কাঠামো নির্ধারণ করে।
 */
export interface IUser {
  _id?: Types.ObjectId;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string;
  role: UserRole;
  phone?: string;
  address?: string;
  isActive: boolean;
  businessName?: string;
  businessDescription?: string;
  businessImage?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

// BetterAuth-এর আসল "user" কালেকশনের সাথে যুক্ত Mongoose স্কিমা
const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: [true, "Name is required."],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required."],
      unique: true,
      lowercase: true,
      trim: true,
    },
    emailVerified: {
      type: Boolean,
      required: true,
      default: false,
    },
    image: {
      type: String,
      trim: true,
    },
    role: {
      type: String,
      enum: ["customer", "manager", "admin"],
      required: true,
      default: "customer",
    },
    phone: {
      type: String,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
    isActive: {
      type: Boolean,
      required: true,
      default: true,
    },
    businessName: {
      type: String,
      trim: true,
    },
    businessDescription: {
      type: String,
      trim: true,
    },
    businessImage: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
    // BetterAuth ডিফল্টভাবে সিঙ্গুলার "user" কালেকশনে ডেটা সেভ করে, তাই এখানেও সেটিই ব্যবহার করা হলো
    collection: "user",
  },
);

// MongoDB-এর user কালেকশনের সাথে সংযুক্ত User মডেল
export const User = model<IUser>("User", userSchema);
