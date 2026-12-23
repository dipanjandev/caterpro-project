import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { jwt } from "better-auth/plugins";
import { MongoClient } from "mongodb";
import { env } from "../config/env.js";

// BetterAuth-এর জন্য MongoDB নেটিভ ক্লায়েন্ট (Mongoose-এর মতো একই caterpro-db ডাটাবেস ব্যবহার করবে)
const mongoClient = new MongoClient(env.MONGODB_URI);
const db = mongoClient.db("caterpro-db");

// ফ্রন্টএন্ড URL-এর শেষে অতিরিক্ত "/" থাকলে বাদ দেওয়া হচ্ছে যেন callback URL ও issuer একদম নির্ভুল থাকে
const clientUrl = env.CLIENT_URL.replace(/\/+$/, "");

// ফ্রন্টএন্ড URL HTTPS হলে প্রোডাকশন সিকিউর কুকি চালু হবে, আর লোকালে (http://localhost) স্বাভাবিক HTTP কুকি চলবে
const isHttpsClient = clientUrl.startsWith("https://");

/**
 * CaterPro ব্যাকএন্ডের মূল BetterAuth কনফিগারেশন।
 * ফ্রন্টএন্ডের `next.config.ts` প্রক্সি (`/api/auth/*`) দিয়ে সব Auth রিকোয়েস্ট আসায়
 * এখানে `baseURL` হিসেবে `CLIENT_URL` রাখা হয়েছে। এর ফলে:
 * ১. Google OAuth কলব্যাক URL হয় `<CLIENT_URL>/api/auth/callback/google`
 * ২. কুকি হয় first-party (`SameSite=Lax`), তাই Incognito ও Safari-তেও ব্লক হয় না
 * ৩. যেকোনো OAuth এরর হলে ব্যাকএন্ডের 404-এ না গিয়ে সরাসরি `<CLIENT_URL>/login`-এ ফিরিয়ে নেয়
 */
export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client: mongoClient,
  }),
  secret: env.BETTER_AUTH_SECRET,
  baseURL: clientUrl,
  trustedOrigins: [clientUrl],
  onAPIError: {
    errorURL: `${clientUrl}/login`,
  },
  emailAndPassword: {
    enabled: true,
  },
  // Next.js rewrites প্রক্সির মাধ্যমে কুকি first-party হওয়ায় আর partitioned বা SameSite=None লাগে না
  advanced: {
    useSecureCookies: isHttpsClient,
    defaultCookieAttributes: {
      sameSite: "lax",
      secure: isHttpsClient,
      httpOnly: true,
    },
  },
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
