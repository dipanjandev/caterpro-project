import { GoogleGenAI } from "@google/genai";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

// সার্ভার জুড়ে একই Gemini ক্লায়েন্ট ইনস্ট্যান্স পুনর্ব্যবহার করার জন্য ক্যাশ
let geminiClient: GoogleGenAI | null = null;

/**
 * Gemini AI ক্লায়েন্ট রিটার্ন করে।
 * GEMINI_API_KEY কনফিগার করা না থাকলে স্পষ্ট 503 এরর থ্রো করে,
 * আর কনফিগার করা থাকলে একবারই ইনস্ট্যান্স তৈরি করে পুনর্ব্যবহার করে।
 */
export function getGeminiClient(): GoogleGenAI {
  if (!env.GEMINI_API_KEY) {
    throw new AppError(
      503,
      "CaterPro Assistant is not configured on the server yet.",
    );
  }

  if (!geminiClient) {
    geminiClient = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  }

  return geminiClient;
}
