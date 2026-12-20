import { Router } from "express";
import {
  createPackage,
  getPublicPackageById,
  getPublicPackages,
} from "./package.controller.js";

// /api/v1/packages সংক্রান্ত সব রুট এই রাউটারে রাখা হচ্ছে
const packageRouter: Router = Router();

// পাবলিক প্যাকেজ তালিকা (সার্চ, ফিল্টার, সর্টিং ও পেজিনেশনসহ)
packageRouter.get("/", getPublicPackages);

// নতুন ক্যাটারিং প্যাকেজ তৈরির এন্ডপয়েন্ট (এম্বেডেড মেনু আইটেমসহ)
// TODO: সিকিউরিটি ধাপে এখানে verifyAuth এবং requireRole(["manager"]) মিডলওয়্যার যুক্ত করতে হবে।
packageRouter.post("/", createPackage);

// নোট: ভবিষ্যতে /manage/my ও /manage/all রুটগুলো অবশ্যই /:id রুটের ওপরে বসাতে হবে
// আইডি অনুযায়ী একটি পাবলিক প্যাকেজের বিস্তারিত তথ্য
packageRouter.get("/:id", getPublicPackageById);

export { packageRouter };
