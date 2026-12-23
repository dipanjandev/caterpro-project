import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { jwt } from "better-auth/plugins";
import { MongoClient } from "mongodb";
import { env } from "../config/env.js";

// BetterAuth-এর জন্য MongoDB নেটিভ ক্লায়েন্ট (Mongoose-এর মতো একই caterpro-db ডাটাবেস ব্যবহার করবে)
const mongoClient = new MongoClient(env.MONGODB_URI);
const db = mongoClient.db("caterpro-db");

// প্রোডাকশন বা HTTPS ডিপ্লয়মেন্টে ফ্রন্টএন্ড ও ব্যাকএন্ড আলাদা ডোমেইনে (.vercel.app) থাকে,
// তাই ক্রস-সাইট কুকি চালু রাখতে নিচের সিকিউর কনফিগারেশন ব্যবহার করা হয়
const isCrossSiteHttps =
  env.NODE_ENV === "production" || env.BETTER_AUTH_URL.startsWith("https://");

/**
 * CaterPro ব্যাকএন্ডের মূল BetterAuth কনফিগারেশন।
 * এখানে Email/Password লগইন, JWT/JWKS, ক্রস-সাইট কুকি এবং ইউজারের রোল সিকিউরিটি সেট করা হয়েছে।
 */
export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client: mongoClient,
  }),
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  trustedOrigins: [env.CLIENT_URL],
  emailAndPassword: {
    enabled: true,
  },
  // আলাদা ডোমেইন (.vercel.app) থেকে লগইন সেশন কুকি ব্রাউজারে সেভ ও পাঠানোর জন্য
  // SameSite=None, Secure এবং Partitioned (CHIPS) চালু করা হয়েছে (লোকালে HTTP-তে স্বাভাবিক Lax থাকবে)
  ...(isCrossSiteHttps
    ? {
        advanced: {
          useSecureCookies: true,
          defaultCookieAttributes: {
            sameSite: "none",
            secure: true,
            partitioned: true,
          },
        },
      }
    : {}),
  // Google Client ID ও Secret দুটিই .env-এ থাকলে Google OAuth চালু হয়
  // (নতুন Google ইউজারের role ও isActive নিচের additionalFields অনুযায়ী সার্ভার থেকে অটো সেট হয়)
  ...(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
    ? {
        socialProviders: {
          google: {
            clientId: env.GOOGLE_CLIENT_ID,
            clientSecret: env.GOOGLE_CLIENT_SECRET,
          },
        },
      }
    : {}),
  user: {
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "customer",
        input: false, // ইউজার যেন নিজে role পাঠিয়ে admin বা manager হতে না পারে
      },
      isActive: {
        type: "boolean",
        defaultValue: true,
        input: false, // ইউজার যেন নিজে isActive পরিবর্তন করতে না পারে
      },
    },
  },
  plugins: [jwt()],
});
