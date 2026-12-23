import { Router } from "express";
import { requireRole, verifyAuth } from "../../middlewares/auth.js";
import {
  createReview,
  getPackageReviews,
  getTestimonials,
} from "./review.controller.js";

// /api/v1/reviews সংক্রান্ত সব রুট এই রাউটারে রাখা হচ্ছে
const reviewRouter: Router = Router();

// Completed বুকিংয়ের জন্য নতুন রিভিউ জমা দেওয়ার এন্ডপয়েন্ট
reviewRouter.post(
  "/",
  verifyAuth,
  requireRole(["customer", "manager"]),
  createReview,
);

// হোম পেজ টেস্টিমোনিয়াল (পাবলিক রুট)
reviewRouter.get("/testimonials", getTestimonials);

// একটি প্যাকেজের সব রিভিউ ও গড় রেটিং (পাবলিক রুট)
reviewRouter.get("/package/:packageId", getPackageReviews);

export { reviewRouter };
