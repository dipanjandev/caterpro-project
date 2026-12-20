import { type SortOrder, Types } from "mongoose";
import { type PaginationMeta } from "../../types/api.types.js";
import { AppError } from "../../utils/AppError.js";
import { Category } from "../category/category.model.js";
import { type IPackage, Package } from "./package.model.js";
import {
  type CreatePackageInput,
  type GetPackagesQueryInput,
} from "./package.validation.js";

/**
 * populate হওয়া ক্যাটাগরি ফিল্ডের সংক্ষিপ্ত টাইপ (তালিকা ও ডিটেইলস রেসপন্সে ব্যবহৃত)।
 */
export interface PopulatedCategorySummary {
  _id: Types.ObjectId;
  name: string;
}

/**
 * পাবলিক API থেকে রিটার্ন হওয়া প্যাকেজের টাইপ (categoryId অবজেক্ট হিসেবে populate করা)।
 */
export type IPopulatedPackage = Omit<IPackage, "categoryId"> & {
  categoryId: PopulatedCategorySummary;
};

/**
 * পেজিনেটেড প্যাকেজ লিস্ট সার্ভিসের রিটার্ন টাইপ।
 */
export interface PackageListResult {
  packages: IPopulatedPackage[];
  meta: PaginationMeta;
}

/**
 * সার্চ টেক্সটের বিশেষ রেজেক্স অক্ষরগুলো এস্কেপ করে,
 * যাতে ব্যবহারকারীর ইনপুট MongoDB $regex কুয়েরি ভেঙে না দেয় বা ReDoS ঝুঁকি তৈরি না করে।
 */
function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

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

/**
 * পাবলিক ক্যাটারিং প্যাকেজ লিস্ট সংগ্রহ করে:
 * আর্কাইভড বা অনুপলব্ধ প্যাকেজ বাদ দিয়ে সার্চ, ক্যাটাগরি, প্রাইস রেঞ্জ, featured,
 * সর্টিং এবং পেজিনেশন অনুযায়ী ডাটাবেস থেকে ডেটা ও meta রিটার্ন করে।
 */
async function getPublicPackages(
  query: GetPackagesQueryInput,
): Promise<PackageListResult> {
  // TODO: Users/Security ধাপে inactive manager (isActive: false)-দের প্যাকেজও বাদ দিতে হবে।
  const filter: Record<string, unknown> = {
    isArchived: false,
    isAvailable: true,
  };

  if (query.search) {
    const safePattern = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [{ name: safePattern }, { description: safePattern }];
  }

  if (query.category) {
    filter.categoryId = new Types.ObjectId(query.category);
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    const priceRange: Record<string, number> = {};
    if (query.minPrice !== undefined) {
      priceRange.$gte = query.minPrice;
    }
    if (query.maxPrice !== undefined) {
      priceRange.$lte = query.maxPrice;
    }
    filter.pricePerPerson = priceRange;
  }

  if (query.featured !== undefined) {
    filter.isFeatured = query.featured === "true";
  }

  const sortOption: Record<string, SortOrder> =
    query.sort === "price_asc"
      ? { pricePerPerson: 1, createdAt: -1 }
      : query.sort === "price_desc"
        ? { pricePerPerson: -1, createdAt: -1 }
        : { createdAt: -1 };

  const skip = (query.page - 1) * query.limit;

  // লিস্ট ও মোট সংখ্যা একই সময়ে আনা হচ্ছে যাতে রেসপন্স সময় কম লাগে
  const [packages, total] = await Promise.all([
    Package.find(filter)
      .populate<{ categoryId: PopulatedCategorySummary }>("categoryId", "name")
      .sort(sortOption)
      .skip(skip)
      .limit(query.limit)
      .lean<IPopulatedPackage[]>(),
    Package.countDocuments(filter),
  ]);

  const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);

  return {
    packages,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages,
    },
  };
}

/**
 * আইডি অনুযায়ী একটি পাবলিক ক্যাটারিং প্যাকেজের বিস্তারিত তথ্য রিটার্ন করে।
 * প্যাকেজ না থাকলে বা আর্কাইভড/অনুপলব্ধ হলে 404 এরর দেয়।
 */
async function getPublicPackageById(id: string): Promise<IPopulatedPackage> {
  // TODO: সিকিউরিটি ধাপে owner manager/admin-এর জন্য আর্কাইভড ভিউ এবং manager info ও reviews যুক্ত হবে।
  const packageDoc = await Package.findOne({
    _id: new Types.ObjectId(id),
    isArchived: false,
    isAvailable: true,
  })
    .populate<{ categoryId: PopulatedCategorySummary }>("categoryId", "name")
    .lean<IPopulatedPackage | null>();

  if (!packageDoc) {
    throw new AppError(404, "Package not found.");
  }

  return packageDoc;
}

// প্যাকেজ সংক্রান্ত বিজনেস লজিক একসাথে এক্সপোর্ট করা হলো
export const packageService = {
  createPackage,
  getPublicPackages,
  getPublicPackageById,
};
