import { Router } from "express";
import { requireRole, verifyAuth } from "../../middlewares/auth.js";
import {
  createManager,
  getAllUsers,
  getMe,
  updateMe,
  updateUserRole,
  updateUserStatus,
} from "./user.controller.js";

// /api/v1/users সংক্রান্ত সব রুট এই রাউটারে রাখা হচ্ছে
const userRouter: Router = Router();

// অ্যাডমিন ড্যাশবোর্ডের জন্য সব ইউজারের তালিকা (রোল ফিল্টার, সার্চ ও পেজিনেশনসহ)
userRouter.get("/", verifyAuth, requireRole(["admin"]), getAllUsers);

// অ্যাডমিন ড্যাশবোর্ডের জন্য নতুন ক্যাটারিং ম্যানেজার অ্যাকাউন্ট তৈরির এন্ডপয়েন্ট
userRouter.post(
  "/managers",
  verifyAuth,
  requireRole(["admin"]),
  createManager,
);

// লগইন করা ইউজারের নিজের প্রোফাইল দেখার এন্ডপয়েন্ট
userRouter.get("/me", verifyAuth, getMe);

// লগইন করা ইউজারের নিজের প্রোফাইল আপডেট করার এন্ডপয়েন্ট (role ও isActive পরিবর্তন ব্লকড)
userRouter.patch("/me", verifyAuth, updateMe);

// অ্যাডমিনের মাধ্যমে কোনো ইউজারের রোল (customer / manager / admin) পরিবর্তনের এন্ডপয়েন্ট
userRouter.patch("/:id/role", verifyAuth, requireRole(["admin"]), updateUserRole);

// অ্যাডমিনের মাধ্যমে কোনো ইউজারের অ্যাক্টিভ/ইনঅ্যাক্টিভ স্ট্যাটাস পরিবর্তনের এন্ডপয়েন্ট
userRouter.patch(
  "/:id/status",
  verifyAuth,
  requireRole(["admin"]),
  updateUserStatus,
);

export { userRouter };
