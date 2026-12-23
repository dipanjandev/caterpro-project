import mongoose from "mongoose";
import { env } from "./env.js";

// সার্ভারলেস (যেমন Vercel) পরিবেশে একই কানেকশন পুনর্ব্যবহার করার জন্য প্রমিজ ক্যাশ করা হচ্ছে
let connectionPromise: Promise<typeof mongoose> | null = null;

/**
 * MongoDB ডাটাবেসের সাথে সংযোগ স্থাপন করে।
 * আগে থেকেই কানেক্টেড থাকলে নতুন কানেকশন না খুলে বিদ্যমানটিই ব্যবহার করে,
 * এবং কানেকশন ফেইল করলে ক্যাশ রিসেট করে যাতে পরের রিকোয়েস্টে আবার চেষ্টা করা যায়।
 */
export async function connectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  try {
    if (!connectionPromise) {
      connectionPromise = mongoose.connect(env.MONGODB_URI, {
        dbName: "caterpro-db",
      });
    }

    await connectionPromise;
    console.log("MongoDB connected successfully.");
  } catch (error: unknown) {
    connectionPromise = null;
    const errorMessage =
      error instanceof Error ? error.message : "Unknown database error";
    console.error(`MongoDB connection failed: ${errorMessage}`);
    throw error;
  }
}
