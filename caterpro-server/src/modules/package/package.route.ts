import { Router } from "express";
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
// TODO: সিকিউরিটি ধাপে এখানে verifyAuth এবং requireRole(["manager"]) মিডলওয়্যার যুক্ত করতে হবে।
packageRouter.get("/manage/my", getManagerPackages);

// অ্যাডমিন মডারেশনের জন্য সব প্যাকেজের তালিকা (অবশ্যই /:id রুটের ওপরে রাখতে হবে)
// TODO: সিকিউরিটি ধাপে এখানে verifyAuth এবং requireRole(["admin"]) মিডলওয়্যার যুক্ত করতে হবে।
packageRouter.get("/manage/all", getAllPackagesForAdmin);

// নতুন ক্যাটারিং প্যাকেজ তৈরির এন্ডপয়েন্ট (এম্বেডেড মেনু আইটেমসহ)
// TODO: সিকিউরিটি ধাপে এখানে verifyAuth এবং requireRole(["manager"]) মিডলওয়্যার যুক্ত করতে হবে।
packageRouter.post("/", createPackage);

// আইডি অনুযায়ী একটি পাবলিক প্যাকেজের বিস্তারিত তথ্য
packageRouter.get("/:id", getPublicPackageById);

// বিদ্যমান প্যাকেজ ও এম্বেডেড মেনু আইটেম আপডেটের এন্ডপয়েন্ট
// TODO: সিকিউরিটি ধাপে এখানে verifyAuth এবং requireRole(["manager", "admin"]) + ownership চেক যুক্ত করতে হবে।
packageRouter.patch("/:id", updatePackage);

// প্যাকেজ আর্কাইভ বা ডিলিট করার এন্ডপয়েন্ট
// TODO: সিকিউরিটি ধাপে এখানে verifyAuth এবং requireRole(["manager", "admin"]) + ownership চেক যুক্ত করতে হবে।
packageRouter.delete("/:id", deletePackage);

export { packageRouter };
