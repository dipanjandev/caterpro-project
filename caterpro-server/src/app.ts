import { toNodeHandler } from "better-auth/node";
import cors from "cors";
import express, {
  type Application,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { connectDatabase } from "./config/db.js";
import { env } from "./config/env.js";
import { auth } from "./lib/auth.js";
import { globalErrorHandler } from "./middlewares/errorHandler.js";
import { notFoundHandler } from "./middlewares/notFound.js";
import router from "./routes/index.js";

const app: Application = express();

// নির্ধারিত ফ্রন্টএন্ড (CLIENT_URL) থেকে আসা রিকোয়েস্ট ও কুকি/হেডার (credentials) অনুমোদনের জন্য CORS সেটআপ
// শেষে অতিরিক্ত "/" থাকলেও যেন CORS ম্যাচিং না ভাঙে তাই ট্রিম করা হচ্ছে
app.use(
  cors({
    origin: env.CLIENT_URL.replace(/\/+$/, ""),
    credentials: true,
  }),
);

// BetterAuth-এর সব রুট express.json()-এর আগে মাউন্ট করতে হবে।
// Express v5-এ wildcard হিসেবে "{*any}" সিনট্যাক্স ব্যবহার করা বাধ্যতামূলক।
app.all("/api/auth/{*any}", toNodeHandler(auth));

// ইনকামিং রিকোয়েস্টের JSON বডি পার্স করার জন্য মিডলওয়্যার
app.use(express.json());

/**
 * প্রতিটি /api/v1 রিকোয়েস্টের আগে MongoDB কানেকশন নিশ্চিত করে।
 * Vercel Serverless-এ `src/server.ts` চালু না হয়ে সরাসরি `app` ইমপোর্ট হতে পারে,
 * তাই এখানে কানেকশন ক্যাশড অবস্থায় চেক করা জরুরি।
 */
async function ensureDatabaseConnection(
  _req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await connectDatabase();
    next();
  } catch (error: unknown) {
    next(error);
  }
}

// প্রজেক্টের সব /api/v1 এন্ডপয়েন্ট সেন্ট্রাল রাউটারে যুক্ত করা হলো
app.use("/api/v1", ensureDatabaseConnection, router);

// নির্ধারিত রুট না মিললে ৪০৪ এরর পাঠানো এবং সবশেষে গ্লোবাল এরর হ্যান্ডলার চালানো
app.use(notFoundHandler);
app.use(globalErrorHandler);

export default app;
