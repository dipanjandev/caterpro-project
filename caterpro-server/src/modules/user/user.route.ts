import { Router } from "express";
import { getMe } from "./user.controller.js";

// /api/v1/users সংক্রান্ত সব রুট এই রাউটারে রাখা হচ্ছে
const userRouter: Router = Router();

// লগইন করা ইউজারের নিজের প্রোফাইল দেখার এন্ডপয়েন্ট
// TODO: সিকিউরিটি ধাপে এখানে verifyAuth মিডলওয়্যার যুক্ত করতে হবে।
userRouter.get("/me", getMe);

export { userRouter };
