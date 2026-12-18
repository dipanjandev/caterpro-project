import { Router } from "express";
import { getCategories } from "./category.controller.js";

// /api/v1/categories সংক্রান্ত সব রুট এই রাউটারে রাখা হচ্ছে
const categoryRouter: Router = Router();

// সব অ্যাক্টিভ ক্যাটাগরি দেখার পাবলিক এন্ডপয়েন্ট
categoryRouter.get("/", getCategories);

export { categoryRouter };
