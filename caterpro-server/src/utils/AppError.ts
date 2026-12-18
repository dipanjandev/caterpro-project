import { type ApiErrorDetail } from "../types/api.types.js";

/**
 * কাস্টম অ্যাপ্লিকেশন এরর ক্লাস:
 * সার্ভিস বা কন্ট্রোলার থেকে নির্দিষ্ট HTTP স্ট্যাটাস কোড ও বিস্তারিত এরর মেসেজ পাঠানোর জন্য ব্যবহৃত হয়।
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly errorDetails?: ApiErrorDetail[];
  public readonly isOperational: boolean;

  /**
   * নতুন AppError ইনস্ট্যান্স তৈরি করে এবং মূল Error স্ট্যাক সংরক্ষণ করে।
   */
  constructor(
    statusCode: number,
    message: string,
    errorDetails?: ApiErrorDetail[],
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.errorDetails = errorDetails;
    this.isOperational = true;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}
