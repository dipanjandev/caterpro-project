import "dotenv/config";
import { z } from "zod";

/**
 * এনভায়রনমেন্ট ভ্যারিয়েবলের স্কিমা:
 * সার্ভার চালুর আগেই সব কনফিগারেশন সঠিক টাইপ ও ফরম্যাটে আছে কি না তা যাচাই করে।
 */
const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  CLIENT_URL: z.string().trim().url().default("http://localhost:3000"),
  MONGODB_URI: z
    .string()
    .trim()
    .min(1, { message: "MONGODB_URI is required" })
    .refine(
      (value) =>
        value === undefined ||
        value.startsWith("mongodb://") ||
        value.startsWith("mongodb+srv://"),
      {
        message: "MONGODB_URI must start with mongodb:// or mongodb+srv://",
      },
    ),

  BETTER_AUTH_SECRET: z
    .string()
    .trim()
    .min(32, { message: "BETTER_AUTH_SECRET must be at least 32 characters" }),
  BETTER_AUTH_URL: z.string().trim().url().default("http://localhost:5000"),

  GOOGLE_CLIENT_ID: z.string().trim().min(1).optional(),
  GOOGLE_CLIENT_SECRET: z.string().trim().min(1).optional(),

  IMGBB_API_KEY: z.string().trim().min(1).optional(),

  STRIPE_SECRET_KEY: z
    .string()
    .trim()
    .min(1)
    .refine((v) => v.startsWith("sk_"), {
      message: "STRIPE_SECRET_KEY must start with sk_",
    })
    .optional(),

  GEMINI_API_KEY: z.string().trim().min(1).optional(),

  GEMINI_MODEL: z.string().trim().min(1).default("gemini-2.5-flash"),
});

/**
 * যাচাইকৃত (validated) এনভায়রনমেন্ট কনফিগারেশন টাইপ।
 */
export type EnvConfig = z.infer<typeof envSchema>;

/**
 * process.env পার্স ও ভ্যালিডেট করে; ভুল থাকলে আসল সিক্রেট মান না দেখিয়েই স্পষ্ট বার্তা দিয়ে প্রক্রিয়া থামায়।
 */
function loadEnv(): EnvConfig {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    const invalidFields = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("; ");

    console.error(`Invalid environment configuration -> ${invalidFields}`);
    process.exit(1);
  }

  return parsed.data;
}

export const env: EnvConfig = loadEnv();
