import { model, Schema, Types } from "mongoose";

/**
 * বুকিং স্ট্যাটাসের অনুমোদিত তালিকা (Lifecycle ক্রমানুসারে):
 * একই অ্যারে মডেল ও Zod ভ্যালিডেশনে শেয়ার করে টাইপ-সামঞ্জস্য নিশ্চিত করা হয়।
 */
export const BOOKING_STATUSES = [
  "Pending",
  "Confirmed",
  "Preparation",
  "In Progress",
  "Completed",
  "Rejected",
  "Cancelled",
] as const;

/**
 * পেমেন্ট স্ট্যাটাসের অনুমোদিত তালিকা।
 */
export const PAYMENT_STATUSES = [
  "Unpaid",
  "Pending",
  "Paid",
  "Failed",
  "Refunded",
] as const;

/**
 * ম্যানেজারের প্রাথমিক সিদ্ধান্তের (Pending -> Confirmed/Rejected) অনুমোদিত স্ট্যাটাস।
 */
export const MANAGER_DECISION_STATUSES = ["Confirmed", "Rejected"] as const;

/**
 * ইভেন্ট অগ্রগতির (Confirmed -> Preparation -> In Progress -> Completed) অনুমোদিত স্ট্যাটাস।
 */
export const MANAGER_PROGRESS_STATUSES = [
  "Preparation",
  "In Progress",
  "Completed",
] as const;

/**
 * অ্যাডমিন মডারেশনের মাধ্যমে সরাসরি বাতিল/প্রত্যাখ্যান করার অনুমোদিত স্ট্যাটাস।
 */
export const ADMIN_MODERATION_STATUSES = ["Cancelled", "Rejected"] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export type ManagerDecisionStatus = (typeof MANAGER_DECISION_STATUSES)[number];
export type ManagerProgressStatus = (typeof MANAGER_PROGRESS_STATUSES)[number];
export type AdminModerationStatus = (typeof ADMIN_MODERATION_STATUSES)[number];

/**
 * বুকিংয়ের সময় সংরক্ষিত প্রতিটি মেনু আইটেমের স্ন্যাপশট টাইপ।
 * পরে মূল প্যাকেজের মেনু পরিবর্তন বা আর্কাইভ হলেও পুরোনো বুকিংয়ের রেকর্ড অক্ষত থাকে।
 */
export interface IBookingMenuItemSnapshot {
  name: string;
  description?: string;
  foodCategory: string;
  image?: string;
}

/**
 * বুকিংয়ের সময় হিমায়িত (frozen) প্যাকেজ স্ন্যাপশট টাইপ।
 * totalAmount হিসাব করার জন্য ব্যবহৃত আসল pricePerPerson এখানে সংরক্ষিত থাকে।
 */
export interface IPackageSnapshot {
  name: string;
  pricePerPerson: number;
  image?: string;
  menuItems: IBookingMenuItemSnapshot[];
}

/**
 * ক্যাটারিং বুকিং ডকুমেন্টের টাইপস্ক্রিপ্ট ইন্টারফেস:
 * MongoDB-এর bookings কালেকশনের প্রতিটি রেকর্ডের কাঠামো নির্ধারণ করে।
 */
export interface IBooking {
  _id?: Types.ObjectId;
  customerId: Types.ObjectId;
  managerId: Types.ObjectId;
  packageId: Types.ObjectId;
  packageSnapshot: IPackageSnapshot;
  eventType: string;
  eventDate: Date;
  location: string;
  guestCount: number;
  specialInstructions?: string;
  totalAmount: number;
  bookingStatus: BookingStatus;
  paymentStatus: PaymentStatus;
  isFlagged: boolean;
  flagReason?: string;
  adminNote?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

// স্ন্যাপশটের ভেতরের মেনু আইটেম সাব-ডকুমেন্ট স্কিমা (আলাদা _id প্রয়োজন নেই)
const bookingMenuItemSnapshotSchema = new Schema<IBookingMenuItemSnapshot>(
  {
    name: {
      type: String,
      required: [true, "Menu item snapshot name is required."],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    foodCategory: {
      type: String,
      required: [true, "Menu item snapshot food category is required."],
      trim: true,
    },
    image: {
      type: String,
      trim: true,
    },
  },
  { _id: false },
);

// বুকিংয়ের সময় সংরক্ষিত প্যাকেজের স্থির স্ন্যাপশট স্কিমা
const packageSnapshotSchema = new Schema<IPackageSnapshot>(
  {
    name: {
      type: String,
      required: [true, "Package snapshot name is required."],
      trim: true,
    },
    pricePerPerson: {
      type: Number,
      required: [true, "Package snapshot price per person is required."],
      min: [1, "Price per person must be at least 1."],
    },
    image: {
      type: String,
      trim: true,
    },
    menuItems: {
      type: [bookingMenuItemSnapshotSchema],
      required: true,
      default: [],
    },
  },
  { _id: false },
);

// ক্যাটারিং বুকিংয়ের মূল Mongoose স্কিমা (রেফারেন্স, ইন্ডেক্স, স্ট্যাটাস এনাম ও মডারেশন ফিল্ডসহ)
const bookingSchema = new Schema<IBooking>(
  {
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
    packageId: {
      type: Schema.Types.ObjectId,
      ref: "Package",
      required: [true, "Package ID is required."],
      index: true,
    },
    packageSnapshot: {
      type: packageSnapshotSchema,
      required: [true, "Package snapshot is required."],
    },
    eventType: {
      type: String,
      required: [true, "Event type is required."],
      trim: true,
    },
    eventDate: {
      type: Date,
      required: [true, "Event date is required."],
    },
    location: {
      type: String,
      required: [true, "Event location is required."],
      trim: true,
    },
    guestCount: {
      type: Number,
      required: [true, "Guest count is required."],
      min: [1, "Guest count must be at least 1."],
    },
    specialInstructions: {
      type: String,
      trim: true,
    },
    // সার্ভার-সাইডে হিসাবকৃত চূড়ান্ত মূল্য (pricePerPerson * guestCount); ক্লায়েন্টের পাঠানো দাম কখনোই বিশ্বাস করা হয় না
    totalAmount: {
      type: Number,
      required: [true, "Total amount is required."],
      min: [1, "Total amount must be at least 1."],
    },
    bookingStatus: {
      type: String,
      enum: BOOKING_STATUSES,
      required: true,
      default: "Pending",
      index: true,
    },
    // শুধু সার্ভার-সাইড পেমেন্ট ভেরিফিকেশন সম্পন্ন হলেই paymentStatus "Paid" হবে
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      required: true,
      default: "Unpaid",
    },
    isFlagged: {
      type: Boolean,
      required: true,
      default: false,
    },
    flagReason: {
      type: String,
      trim: true,
    },
    adminNote: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: "bookings",
  },
);

// সরাসরি MongoDB-এর bookings কালেকশনের সাথে সংযুক্ত Booking মডেল
export const Booking = model<IBooking>("Booking", bookingSchema);
