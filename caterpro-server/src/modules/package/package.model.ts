import { model, Schema, Types } from "mongoose";

/**
 * প্যাকেজের ভেতরে এম্বেডেড মেনু আইটেমের টাইপস্ক্রিপ্ট ইন্টারফেস:
 * আলাদা /menus কালেকশন না করে সরাসরি প্রতিটি প্যাকেজ ডকুমেন্টের ভেতরে সংরক্ষণ করা হয়।
 */
export interface IMenuItem {
  _id?: Types.ObjectId;
  name: string;
  description?: string;
  foodCategory: string;
  image?: string;
}

/**
 * ক্যাটারিং প্যাকেজের টাইপস্ক্রিপ্ট ইন্টারফেস:
 * ডাটাবেসের packages কালেকশনের প্রতিটি ডকুমেন্টের কাঠামো নির্ধারণ করে।
 */
export interface IPackage {
  _id?: Types.ObjectId;
  managerId: Types.ObjectId;
  categoryId: Types.ObjectId;
  name: string;
  description: string;
  image: string;
  pricePerPerson: number;
  minGuestCount: number;
  isAvailable: boolean;
  isArchived: boolean;
  isFeatured: boolean;
  menuItems: IMenuItem[];
  additionalInfo?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

// এম্বেডেড মেনু আইটেম সাব-ডকুমেন্ট স্কিমা (Mongoose স্বয়ংক্রিয়ভাবে _id তৈরি করে)
const menuItemSchema = new Schema<IMenuItem>({
  name: {
    type: String,
    required: [true, "Menu item name is required."],
    trim: true,
  },
  description: {
    type: String,
    trim: true,
  },
  foodCategory: {
    type: String,
    required: [true, "Food category is required."],
    trim: true,
  },
  image: {
    type: String,
    trim: true,
  },
});

// ক্যাটারিং প্যাকেজের Mongoose স্কিমা (ইন্ডেক্স, ভ্যালিডেশন ও টাইমস্ট্যাম্পসহ)
const packageSchema = new Schema<IPackage>(
  {
    managerId: {
      type: Schema.Types.ObjectId,
      ref: "users",
      required: [true, "Manager ID is required."],
      index: true,
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "Category ID is required."],
      index: true,
    },
    name: {
      type: String,
      required: [true, "Package name is required."],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Package description is required."],
      trim: true,
    },
    image: {
      type: String,
      required: [true, "Package cover image URL is required."],
      trim: true,
    },
    pricePerPerson: {
      type: Number,
      required: [true, "Price per person is required."],
      min: [1, "Price per person must be at least 1."],
    },
    minGuestCount: {
      type: Number,
      required: true,
      default: 1,
      min: [1, "Minimum guest count must be at least 1."],
    },
    isAvailable: {
      type: Boolean,
      required: true,
      default: true,
    },
    isArchived: {
      type: Boolean,
      required: true,
      default: false,
    },
    isFeatured: {
      type: Boolean,
      required: true,
      default: false,
      index: true,
    },
    menuItems: {
      type: [menuItemSchema],
      required: true,
      default: [],
    },
    additionalInfo: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: "packages",
  },
);

// সরাসরি MongoDB-এর packages কালেকশনের সাথে সংযুক্ত Package মডেল
export const Package = model<IPackage>("Package", packageSchema);
