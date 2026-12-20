import { Types } from "mongoose";
import { AppError } from "../../utils/AppError.js";
import { Category } from "../category/category.model.js";
import { type IPackage, Package } from "./package.model.js";
import { type CreatePackageInput } from "./package.validation.js";

/**
 * নতুন ক্যাটারিং প্যাকেজ ডাটাবেসে সংরক্ষণ করে:
 * প্রথমে নির্বাচিত ক্যাটাগরিটি অ্যাক্টিভ কি না তা যাচাই করে, এরপর সার্ভার-সাইডেই
 * isArchived এবং isFeatured ফ্ল্যাগ false হিসেবে বাধ্যতামূলকভাবে সেট করে।
 */
async function createPackage(payload: CreatePackageInput): Promise<IPackage> {
  const categoryExists = await Category.exists({
    _id: payload.categoryId,
    isActive: true,
  });

  if (!categoryExists) {
    throw new AppError(404, "Selected category does not exist or is inactive.");
  }

  // TODO: সিকিউরিটি ধাপে verifyAuth যুক্ত হলে managerId সরাসরি req.user.id থেকে পাস করা হবে।
  const createdPackage = await Package.create({
    managerId: new Types.ObjectId(payload.managerId),
    categoryId: new Types.ObjectId(payload.categoryId),
    name: payload.name,
    description: payload.description,
    image: payload.image,
    pricePerPerson: payload.pricePerPerson,
    minGuestCount: payload.minGuestCount,
    isAvailable: payload.isAvailable,
    // নিরাপত্তার স্বার্থে নতুন প্যাকেজে এই দুটি ফ্ল্যাগ সবসময় সার্ভার থেকে false সেট করা হয়
    isArchived: false,
    isFeatured: false,
    menuItems: payload.menuItems,
    additionalInfo: payload.additionalInfo,
  });

  return createdPackage.toObject();
}

// প্যাকেজ সংক্রান্ত বিজনেস লজিক একসাথে এক্সপোর্ট করা হলো
export const packageService = {
  createPackage,
};
