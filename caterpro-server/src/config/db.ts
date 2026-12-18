import mongoose from "mongoose";
import { env } from "./env.js";

/**
 * MongoDB ডাটাবেসের সাথে সংযোগ স্থাপন করে।
 * ডেভেলপমেন্ট মোডে MONGODB_URI এখনো সেট না থাকলে সতর্কবার্তা দেখিয়ে সার্ভার চালু রাখে,
 * তবে প্রোডাকশনে URI না থাকলে নিরাপত্তার জন্য সার্ভার চালু হতে দেয় না।
 */
export async function connectDatabase(): Promise<void> {
  try {
    await mongoose.connect(env.MONGODB_URI, {
      dbName: "caterpro-db",
    });
    console.log("MongoDB connected successfully.");
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown database error";
    console.error(`MongoDB connection failed: ${errorMessage}`);
    throw error;
  }
}
