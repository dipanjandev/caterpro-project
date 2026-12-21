import Stripe from "stripe";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

// সার্ভার জুড়ে একই Stripe ক্লায়েন্ট ইনস্ট্যান্স পুনর্ব্যবহার করার জন্য ক্যাশ
let stripeClient: Stripe | null = null;

/**
 * Stripe ক্লায়েন্ট রিটার্ন করে।
 * STRIPE_SECRET_KEY কনফিগার করা না থাকলে স্পষ্ট ৫০০ এরর থ্রো করে,
 * আর কনফিগার করা থাকলে একবারই ইনস্ট্যান্স তৈরি করে পুনর্ব্যবহার করে।
 */
export function getStripeClient(): Stripe {
  if (!env.STRIPE_SECRET_KEY) {
    throw new AppError(500, "Stripe is not configured on the server.");
  }

  if (!stripeClient) {
    stripeClient = new Stripe(env.STRIPE_SECRET_KEY);
  }

  return stripeClient;
}
