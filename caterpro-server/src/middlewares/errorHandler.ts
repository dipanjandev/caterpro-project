import { type NextFunction, type Request, type Response } from "express";
import mongoose from "mongoose";
import { ZodError } from "zod";
import { env } from "../config/env.js";
import { type ApiErrorDetail, type ApiErrorResponse } from "../types/api.types.js";
import { AppError } from "../utils/AppError.js";

interface NormalizedError {
  statusCode: number;
  message: string;
  errorDetails?: ApiErrorDetail[];
}

interface MongoDuplicateKeyError {
  code: number;
  keyValue?: Record<string, unknown>;
}

interface JsonSyntaxError extends SyntaxError {
  status?: number;
  body?: unknown;
}

/**
 * MongoDB ডুপ্লিকেট কী এরর (code 11000) কি না তা নিরাপদভাবে যাচাই করে।
 */
function isDuplicateKeyError(error: unknown): error is MongoDuplicateKeyError {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === 11000
  );
}

/**
 * রিকোয়েস্টের বডিতে ভুল JSON ফরম্যাট পাঠানো হয়েছে কি না তা যাচাই করে।
 */
function isMalformedJsonError(error: unknown): error is JsonSyntaxError {
  return (
    error instanceof SyntaxError &&
    "status" in error &&
    (error as JsonSyntaxError).status === 400 &&
    "body" in error
  );
}

/**
 * Zod ভ্যালিডেশন এররকে স্ট্যান্ডার্ড API এরর ফরম্যাটে রূপান্তর করে।
 */
function formatZodError(error: ZodError): NormalizedError {
  const errorDetails: ApiErrorDetail[] = error.issues.map((issue) => ({
    path: issue.path.length > 0 ? issue.path.join(".") : undefined,
    message: issue.message,
  }));

  return {
    statusCode: 400,
    message: "Validation failed",
    errorDetails,
  };
}

/**
 * Mongoose স্কিমা ভ্যালিডেশন এররকে স্ট্যান্ডার্ড API এরর ফরম্যাটে রূপান্তর করে।
 */
function formatMongooseValidationError(
  error: mongoose.Error.ValidationError,
): NormalizedError {
  const errorDetails: ApiErrorDetail[] = Object.values(error.errors).map(
    (item) => ({
      path: item.path,
      message: item.message,
    }),
  );

  return {
    statusCode: 400,
    message: "Database validation failed",
    errorDetails,
  };
}

/**
 * অজানা বা নির্দিষ্ট এরর অবজেক্টকে প্রজেক্টের স্ট্যান্ডার্ড HTTP কোড ও মেসেজে রূপান্তর করে।
 */
function normalizeError(error: unknown): NormalizedError {
  if (error instanceof AppError) {
    return {
      statusCode: error.statusCode,
      message: error.message,
      errorDetails: error.errorDetails,
    };
  }

  if (error instanceof ZodError) {
    return formatZodError(error);
  }

  if (error instanceof mongoose.Error.ValidationError) {
    return formatMongooseValidationError(error);
  }

  if (error instanceof mongoose.Error.CastError) {
    return {
      statusCode: 400,
      message: "Invalid resource identifier",
      errorDetails: [
        {
          path: error.path,
          message: `Invalid value provided for ${error.path}`,
        },
      ],
    };
  }

  if (isDuplicateKeyError(error)) {
    const duplicateFields = error.keyValue ? Object.keys(error.keyValue) : [];
    const errorDetails: ApiErrorDetail[] = duplicateFields.map((field) => ({
      path: field,
      message: `${field} already exists`,
    }));

    return {
      statusCode: 409,
      message: "Duplicate value conflict",
      errorDetails: errorDetails.length > 0 ? errorDetails : undefined,
    };
  }

  if (isMalformedJsonError(error)) {
    return {
      statusCode: 400,
      message: "Invalid JSON payload",
    };
  }

  const fallbackMessage =
    env.NODE_ENV !== "production" && error instanceof Error
      ? error.message
      : "Internal server error";

  return {
    statusCode: 500,
    message: fallbackMessage,
  };
}

/**
 * গ্লোবাল এরর হ্যান্ডলার মিডলওয়্যার:
 * অ্যাপের যেকোনো জায়গায় ঘটা এরর ধরে সবসময় একই স্ট্যান্ডার্ড JSON ফরম্যাটে ক্লায়েন্টকে পাঠায়।
 */
export function globalErrorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const normalized = normalizeError(error);

  if (normalized.statusCode >= 500 && env.NODE_ENV !== "test") {
    console.error("Unhandled server error:", error);
  }

  const responseBody: ApiErrorResponse = {
    success: false,
    message: normalized.message,
    ...(normalized.errorDetails
      ? { errorDetails: normalized.errorDetails }
      : {}),
  };

  res.status(normalized.statusCode).json(responseBody);
}
