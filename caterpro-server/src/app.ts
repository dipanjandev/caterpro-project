import cors from "cors";
import express, { type Application } from "express";
import { env } from "./config/env.js";
import { globalErrorHandler } from "./middlewares/errorHandler.js";
import { notFoundHandler } from "./middlewares/notFound.js";
import router from "./routes/index.js";

const app: Application = express();

// নির্ধারিত ফ্রন্টএন্ড (CLIENT_URL) থেকে আসা রিকোয়েস্ট ও কুকি/হেডার (credentials) অনুমোদনের জন্য CORS সেটআপ
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  }),
);

// ইনকামিং রিকোয়েস্টের JSON বডি পার্স করার জন্য মিডলওয়্যার
app.use(express.json());

// প্রজেক্টের সব /api/v1 এন্ডপয়েন্ট সেন্ট্রাল রাউটারে যুক্ত করা হলো
app.use("/api/v1", router);

// নির্ধারিত রুট না মিললে ৪০৪ এরর পাঠানো এবং সবশেষে গ্লোবাল এরর হ্যান্ডলার চালানো
app.use(notFoundHandler);
app.use(globalErrorHandler);

export default app;
