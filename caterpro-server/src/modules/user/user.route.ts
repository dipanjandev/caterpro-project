import { Router } from "express";
import { getMe, updateMe } from "./user.controller.js";

// /api/v1/users সংক্রান্ত সব রুট এই রাউটারে রাখা হচ্ছে
const userRouter: Router = Router();

// লগইন করা ইউজারের নিজের প্রোফাইল দেখার এন্ডপয়েন্ট
// TODO: সিকিউরিটি ধাপে এখানে verifyAuth মিডলওয়্যার যুক্ত করতে হবে।
userRouter.get("/me", getMe);

// লগইন করা ইউজারের নিজের প্রোফাইল আপডেট করার এন্ডপয়েন্ট (role ও isActive পরিবর্তন ব্লকড)
// TODO: সিকিউরিটি ধাপে এখানে verifyAuth মিডলওয়্যার যুক্ত করতে হবে।
userRouter.patch("/me", updateMe);

export { userRouter };
