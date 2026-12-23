import { Router } from "express";
import { requireRole, verifyAuth } from "../../middlewares/auth.js";
import {
  createPackage,
  deletePackage,
  getAllPackagesForAdmin,
  getManagerPackages,
  getPublicPackageById,
  getPublicPackages,
  updatePackage,
} from "./package.controller.js";

// /api/v1/packages সংক্রান্ত সব রুট এই রাউটারে রাখা হচ্ছে
const packageRouter: Router = Router();

// পাবলিক প্যাকেজ তালিকা (সার্চ, ফিল্টার, সর্টিং ও পেজিনেশনসহ)
packageRouter.get("/", getPublicPackages);

// ম্যানেজারের নিজের সব প্যাকেজের তালিকা (অবশ্যই /:id রুটের ওপরে রাখতে হবে)
packageRouter.get(
  "/manage/my",
  verifyAuth,
  requireRole(["manager"]),
  getManagerPackages,
);

// অ্যাডমিন মডারেশনের জন্য সব প্যাকেজের তালিকা (অবশ্যই /:id রুটের ওপরে রাখতে হবে)
packageRouter.get(
  "/manage/all",
  verifyAuth,
  requireRole(["admin"]),
  getAllPackagesForAdmin,
);

// নতুন ক্যাটারিং প্যাকেজ তৈরির এন্ডপয়েন্ট (এম্বেডেড মেনু আইটেমসহ)
packageRouter.post("/", verifyAuth, requireRole(["manager"]), createPackage);

// আইডি অনুযায়ী একটি পাবলিক প্যাকেজের বিস্তারিত তথ্য
packageRouter.get("/:id", getPublicPackageById);

// বিদ্যমান প্যাকেজ ও এম্বেডেড মেনু আইটেম আপডেটের এন্ডপয়েন্ট
packageRouter.patch(
  "/:id",
  verifyAuth,
  requireRole(["manager", "admin"]),
  updatePackage,
);

// প্যাকেজ আর্কাইভ বা ডিলিট করার এন্ডপয়েন্ট
packageRouter.delete(
  "/:id",
  verifyAuth,
  requireRole(["manager", "admin"]),
  deletePackage,
);

export { packageRouter };
