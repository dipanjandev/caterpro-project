import { z } from "zod";

/**
 * চ্যাট ইতিহাসের প্রতিটি মেসেজের ভ্যালিডেশন স্কিমা।
 */
const chatHistoryItemSchema = z.object({
  role: z.enum(["user", "model"]),
  text: z.string().trim().min(1).max(2000),
});

/**
 * POST /api/v1/ai/chat রিকোয়েস্ট বডির Zod ভ্যালিডেশন স্কিমা।
 * টোকেন খরচ ও অপব্যবহার কমাতে মেসেজের দৈর্ঘ্য ও হিস্ট্রি সংখ্যা সীমিত রাখা হয়েছে।
 */
export const chatRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, { message: "Message cannot be empty." })
    .max(1000, { message: "Message must be 1000 characters or fewer." }),
  history: z.array(chatHistoryItemSchema).max(10).default([]),
});

export type ChatRequestInput = z.infer<typeof chatRequestSchema>;
