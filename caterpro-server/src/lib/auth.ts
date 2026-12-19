import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { jwt } from "better-auth/plugins";
import { MongoClient } from "mongodb";
import { env } from "../config/env.js";

// BetterAuth-এর জন্য MongoDB নেটিভ ক্লায়েন্ট (Mongoose-এর মতো একই caterpro-db ডাটাবেস ব্যবহার করবে)
const mongoClient = new MongoClient(env.MONGODB_URI);
const db = mongoClient.db("caterpro-db");

/**
 * CaterPro ব্যাকএন্ডের মূল BetterAuth কনফিগারেশন।
 * এখানে Email/Password লগইন, JWT/JWKS এবং ইউজারের রোল সিকিউরিটি সেট করা হয়েছে।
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
