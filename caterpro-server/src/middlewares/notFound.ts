import { type NextFunction, type Request, type Response } from "express";
import { AppError } from "../utils/AppError.js";

/**
 * অজানা বা অস্তিত্বহীন API রুটে রিকোয়েস্ট এলে ৪০৪ (Not Found) এরর তৈরি করে
 * এবং গ্লোবাল এরর হ্যান্ডলারের কাছে পাঠিয়ে দেয়।
 */
export function notFoundHandler(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const error = new AppError(
    404,
    `Requested route not found: ${req.method} ${req.originalUrl}`,
  );
  next(error);
}
