import cors from "cors";
import express, {
  type Application,
  type Request,
  type Response,
} from "express";
import { env } from "./config/env.js";
import { globalErrorHandler } from "./middlewares/errorHandler.js";
import { notFoundHandler } from "./middlewares/notFound.js";
import { availabilityRouter } from "./modules/availability/availability.route.js";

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

/**
 * রুট এন্ডপয়েন্ট: সার্ভার চালু আছে এবং সাড়া দিচ্ছে কি না তা যাচাই করার জন্য।
 */
app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "CaterPro API server is running",
  });
});

/**
 * ভার্সনড (v1) হেলথ চেক এন্ডপয়েন্ট: সার্ভারের আপটাইম ও লোকাল কানেকশন যাচাই করার জন্য।
 */
app.get("/api/v1/health", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "CaterPro API v1 is healthy",
  });
});

app.use("/availability", availabilityRouter);

// নির্ধারিত রুট না মিললে ৪০৪ এরর পাঠানো এবং সবশেষে গ্লোবাল এরর হ্যান্ডলার চালানো
app.use(notFoundHandler);
app.use(globalErrorHandler);

export default app;
