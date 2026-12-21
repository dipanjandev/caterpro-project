import { model, Schema, Types } from "mongoose";

/**
 * পেমেন্ট রেকর্ডের অনুমোদিত স্ট্যাটাস তালিকা:
 * মডেল ও Zod ভ্যালিডেশনে একই অ্যারে শেয়ার করে টাইপ-সামঞ্জস্য রাখা হয়।
 */
export const PAYMENT_RECORD_STATUSES = [
  "Pending",
  "Paid",
  "Failed",
  "Refunded",
] as const;

export type PaymentRecordStatus = (typeof PAYMENT_RECORD_STATUSES)[number];

/**
 * পেমেন্ট ডকুমেন্টের টাইপস্ক্রিপ্ট ইন্টারফেস:
 * MongoDB-এর payments কালেকশনের প্রতিটি লেনদেনের কাঠামো নির্ধারণ করে।
 */
export interface IPayment {
  _id?: Types.ObjectId;
  bookingId: Types.ObjectId;
  customerId: Types.ObjectId;
  managerId: Types.ObjectId;
  transactionId: string;
  amount: number;
  method: "stripe";
  status: PaymentRecordStatus;
  gatewayResponse?: Record<string, unknown>;
  paidAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

// Stripe পেমেন্ট রেকর্ডের Mongoose স্কিমা
const paymentSchema = new Schema<IPayment>(
  {
    bookingId: {
      type: Schema.Types.ObjectId,
      ref: "Booking",
      required: [true, "Booking ID is required."],
      index: true,
    },
    customerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Customer ID is required."],
      index: true,
    },
    managerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Manager ID is required."],
      index: true,
    },
    transactionId: {
      type: String,
      required: [true, "Transaction ID is required."],
      unique: true,
      trim: true,
    },
    // সম্পূর্ণ booking.totalAmount একক লেনদেনে সংরক্ষিত হয় (আংশিক পেমেন্ট নেই)
    amount: {
      type: Number,
      required: [true, "Payment amount is required."],
      min: [1, "Payment amount must be at least 1."],
    },
    method: {
      type: String,
      enum: ["stripe"],
      required: true,
      default: "stripe",
    },
    // শুধু সার্ভার-সাইডে Stripe সেশন যাচাই করার পরই স্ট্যাটাস "Paid" হবে
    status: {
      type: String,
      enum: PAYMENT_RECORD_STATUSES,
      required: true,
      default: "Pending",
      index: true,
    },
    gatewayResponse: {
      type: Schema.Types.Mixed,
    },
    paidAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    collection: "payments",
  },
);

// সরাসরি MongoDB-এর payments কালেকশনের সাথে সংযুক্ত Payment মডেল
export const Payment = model<IPayment>("Payment", paymentSchema);
