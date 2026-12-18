import { model, Schema } from "mongoose";

/**
 * ক্যাটারিং ক্যাটাগরির টাইপস্ক্রিপ্ট ইন্টারফেস:
 * ডাটাবেসের categories কালেকশনের প্রতিটি ডকুমেন্টের কাঠামো নির্ধারণ করে।
 */
export interface ICategory {
  name: string;
  description?: string;
  image?: string;
  icon?: string;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

// ক্যাটারিং ক্যাটাগরির Mongoose স্কিমা (ডাটাবেস ভ্যালিডেশন ও টাইমস্ট্যাম্পসহ)
const categorySchema = new Schema<ICategory>(
  {
    name: {
      type: String,
      required: [true, "Category name is required."],
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    image: {
      type: String,
      trim: true,
    },
    icon: {
      type: String,
      trim: true,
    },
    isActive: {
      type: Boolean,
      required: true,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: "categories",
  },
);

// সরাসরি MongoDB-এর categories কালেকশনের সাথে সংযুক্ত Category মডেল
export const Category = model<ICategory>("Category", categorySchema);
