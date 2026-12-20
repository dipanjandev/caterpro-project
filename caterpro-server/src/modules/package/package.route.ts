import { Router } from "express";
import { createPackage } from "./package.controller.js";

// /api/v1/packages সংক্রান্ত সব রুট এই রাউটারে রাখা হচ্ছে
const packageRouter: Router = Router();

// নতুন ক্যাটারিং প্যাকেজ তৈরির এন্ডপয়েন্ট (এম্বেডেড মেনু আইটেমসহ)
// TODO: সিকিউরিটি ধাপে এখানে verifyAuth এবং requireRole(["manager"]) মিডলওয়্যার যুক্ত করতে হবে।
packageRouter.post("/", createPackage);

export { packageRouter };
