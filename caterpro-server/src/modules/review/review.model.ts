import { model, Schema, Types } from "mongoose";

/**
 * রিভিউ ডকুমেন্টের টাইপস্ক্রিপ্ট ইন্টারফেস:
 * MongoDB-এর reviews কালেকশনের প্রতিটি কাস্টমার রিভিউয়ের কাঠামো নির্ধারণ করে।
 */
export interface IReview {
  _id?: Types.ObjectId;
  bookingId: Types.ObjectId;
  packageId: Types.ObjectId;
  customerId: Types.ObjectId;
  rating: number;
  comment: string;
  createdAt?: Date;
  updatedAt?: Date;
}

// ক্যাটারিং ইভেন্ট রিভিউ ও টেস্টিমোনিয়ালের Mongoose স্কিমা
const reviewSchema = new Schema<IReview>(
  {
    // প্রতি বুকিংয়ে সর্বোচ্চ ১টি রিভিউ নিশ্চিত করতে unique ইন্ডেক্স ব্যবহার করা হয়েছে
    bookingId: {
      type: Schema.Types.ObjectId,
      ref: "Booking",
      required: [true, "Booking ID is required."],
      unique: true,
    },
    packageId: {
      type: Schema.Types.ObjectId,
      ref: "Package",
      required: [true, "Package ID is required."],
      index: true,
    },
    customerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Customer ID is required."],
      index: true,
    },
    // রেটিং সর্বদা ১ থেকে ৫-এর মধ্যে পূর্ণসংখ্যা হবে
    rating: {
      type: Number,
      required: [true, "Rating is required."],
      min: [1, "Rating must be at least 1."],
      max: [5, "Rating cannot exceed 5."],
    },
    comment: {
      type: String,
      required: [true, "Review comment is required."],
      trim: true,
      minlength: [5, "Review comment must be at least 5 characters long."],
      maxlength: [1000, "Review comment cannot exceed 1000 characters."],
    },
  },
  {
    timestamps: true,
    collection: "reviews",
  },
);

// প্যাকেজ অনুযায়ী সাম্প্রতিক রিভিউ দ্রুত আনতে কম্পাউন্ড ইন্ডেক্স
reviewSchema.index({ packageId: 1, createdAt: -1 });

// হোম পেজ টেস্টিমোনিয়াল কুয়েরির জন্য রেটিং ও তারিখভিত্তিক কম্পাউন্ড ইন্ডেক্স
reviewSchema.index({ rating: -1, createdAt: -1 });

// সরাসরি MongoDB-এর reviews কালেকশনের সাথে সংযুক্ত Review মডেল
export const Review = model<IReview>("Review", reviewSchema);
