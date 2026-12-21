import { Router } from "express";
import {
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from "./category.controller.js";

// /api/v1/categories সংক্রান্ত সব রুট এই রাউটারে রাখা হচ্ছে
const categoryRouter: Router = Router();

// সব অ্যাক্টিভ ক্যাটাগরি দেখার পাবলিক এন্ডপয়েন্ট (অ্যাডমিন includeInactive=true দিয়ে সব দেখতে পারে)
// TODO: সিকিউরিটি ধাপে verifyAuth যুক্ত হলে includeInactive=true শুধুমাত্র admin রোলের জন্য অনুমোদিত হবে।
categoryRouter.get("/", getCategories);

// নতুন ক্যাটাগরি তৈরির অ্যাডমিন এন্ডপয়েন্ট
// TODO: সিকিউরিটি ধাপে verifyAuth ও requireRole(["admin"]) মিডলওয়্যার যুক্ত করতে হবে।
categoryRouter.post("/", createCategory);

// ক্যাটাগরি আপডেট বা Active/Inactive টগলের অ্যাডমিন এন্ডপয়েন্ট
// TODO: সিকিউরিটি ধাপে verifyAuth ও requireRole(["admin"]) মিডলওয়্যার যুক্ত করতে হবে।
categoryRouter.patch("/:id", updateCategory);

// ক্যাটাগরি নিরাপদ ডিলিট বা ডিঅ্যাক্টিভেট করার অ্যাডমিন এন্ডপয়েন্ট
// TODO: সিকিউরিটি ধাপে verifyAuth ও requireRole(["admin"]) মিডলওয়্যার যুক্ত করতে হবে।
categoryRouter.delete("/:id", deleteCategory);

export { categoryRouter };
