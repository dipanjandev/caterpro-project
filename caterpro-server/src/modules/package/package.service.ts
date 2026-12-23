import { type SortOrder, Types } from "mongoose";
import { type PaginationMeta } from "../../types/api.types.js";
import { type AuthenticatedUser } from "../../types/express.d.js";
import { AppError } from "../../utils/AppError.js";
import { Booking } from "../booking/booking.model.js";
import { Category } from "../category/category.model.js";
import { User } from "../user/user.model.js";
import { type IPackage, Package } from "./package.model.js";
import {
  type AdminPackagesQueryInput,
  type CreatePackageInput,
  type GetPackagesQueryInput,
  type ManagerPackagesQueryInput,
  type UpdatePackageInput,
} from "./package.validation.js";

/**
 * populate হওয়া ক্যাটাগরি ফিল্ডের সংক্ষিপ্ত টাইপ (তালিকা ও ডিটেইলস রেসপন্সে ব্যবহৃত)।
 */
export interface PopulatedCategorySummary {
  _id: Types.ObjectId;
  name: string;
}

/**
 * পাবলিক প্যাকেজ ডিটেইলস রেসপন্সে দেখানোর জন্য ম্যানেজারের নিরাপদ তথ্য।
 * প্রাইভেসি বজায় রাখতে এখানে email বা phone কখনোই যুক্ত করা হয় না।
 */
export interface PublicPackageManager {
  _id: Types.ObjectId;
  name: string;
  image?: string;
  businessName?: string;
  businessDescription?: string;
  businessImage?: string;
  address?: string;
}

/**
 * পাবলিক API থেকে রিটার্ন হওয়া প্যাকেজের টাইপ (categoryId অবজেক্ট হিসেবে populate করা)।
 */
export type IPopulatedPackage = Omit<IPackage, "categoryId"> & {
  categoryId: PopulatedCategorySummary;
};

/**
 * GET /api/v1/packages/:id থেকে রিটার্ন হওয়া বিস্তারিত প্যাকেজ টাইপ।
 * managerId আগের মতোই ID থাকে এবং আলাদা manager অবজেক্টে নিরাপদ পাবলিক তথ্য যায়।
 */
export type IPublicPackageDetail = IPopulatedPackage & {
  manager: PublicPackageManager;
};

/**
 * পেজিনেটেড প্যাকেজ লিস্ট সার্ভিসের রিটার্ন টাইপ।
 */
export interface PackageListResult {
  packages: IPopulatedPackage[];
  meta: PaginationMeta;
}

/**
 * প্যাকেজ ডিলিট/আর্কাইভ সার্ভিসের রিটার্ন টাইপ।
 * ভবিষ্যতে বুকিং না থাকলে "deleted" এবং বুকিং থাকলে "archived" রিটার্ন হবে।
 */
export interface DeletePackageResult {
  package: IPackage;
  mode: "archived" | "deleted";
  alreadyArchived: boolean;
}

/**
 * কুয়েরি সর্ট প্যারামিটারকে Mongoose সর্ট অবজেক্টে রূপান্তর করে।
 */
function buildSortOption(
  sort?: "price_asc" | "price_desc",
): Record<string, SortOrder> {
  if (sort === "price_asc") {
    return { pricePerPerson: 1, createdAt: -1 };
  }
  if (sort === "price_desc") {
    return { pricePerPerson: -1, createdAt: -1 };
  }
  return { createdAt: -1 };
}

/**
 * ম্যানেজ লিস্ট (manager ও admin) কুয়েরির জন্য কমন MongoDB ফিল্টার তৈরি করে।
 */
function buildManageFilter(
  query: AdminPackagesQueryInput,
): Record<string, unknown> {
  const filter: Record<string, unknown> = {};

  if (query.managerId) {
    filter.managerId = new Types.ObjectId(query.managerId);
  }

  if (query.search) {
    const safePattern = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [{ name: safePattern }, { description: safePattern }];
  }

  if (query.category) {
    filter.categoryId = new Types.ObjectId(query.category);
  }

  if (query.isAvailable !== undefined) {
    filter.isAvailable = query.isAvailable === "true";
  }

  if (query.isArchived !== undefined) {
    filter.isArchived = query.isArchived === "true";
  }

  if (query.featured !== undefined) {
    filter.isFeatured = query.featured === "true";
  }

  return filter;
}

/**
 * প্রদত্ত ফিল্টার অনুযায়ী পেজিনেটেড ও category-populated প্যাকেজ লিস্ট সংগ্রহ করে।
 */
async function executePaginatedPackageQuery(
  filter: Record<string, unknown>,
  sort: "price_asc" | "price_desc" | undefined,
  page: number,
  limit: number,
): Promise<PackageListResult> {
  const skip = (page - 1) * limit;
  const sortOption = buildSortOption(sort);

  // লিস্ট ও মোট সংখ্যা একই সময়ে আনা হচ্ছে যাতে রেসপন্স সময় কম লাগে
  const [packages, total] = await Promise.all([
    Package.find(filter)
      .populate<{ categoryId: PopulatedCategorySummary }>("categoryId", "name")
      .sort(sortOption)
      .skip(skip)
      .limit(limit)
      .lean<IPopulatedPackage[]>(),
    Package.countDocuments(filter),
  ]);

  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    packages,
    meta: {
      page,
      limit,
      total,
      totalPages,
    },
  };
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
async function createPackage(
  managerId: string,
  payload: CreatePackageInput,
): Promise<IPackage> {
  const categoryExists = await Category.exists({
    _id: payload.categoryId,
    isActive: true,
  });

  if (!categoryExists) {
    throw new AppError(404, "Selected category does not exist or is inactive.");
  }

  const createdPackage = await Package.create({
    managerId: new Types.ObjectId(managerId),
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
 * আর্কাইভড/অনুপলব্ধ প্যাকেজ ও inactive বা non-manager ইউজারের প্যাকেজ বাদ দিয়ে
 * সার্চ, ক্যাটাগরি, প্রাইস রেঞ্জ, featured, সর্টিং এবং পেজিনেশন অনুযায়ী ডেটা ও meta রিটার্ন করে।
 */
async function getPublicPackages(
  query: GetPackagesQueryInput,
): Promise<PackageListResult> {
  // কুয়েরি-টাইমে শুধু অ্যাক্টিভ ম্যানেজারদের প্যাকেজ নেওয়া হচ্ছে,
  // যাতে ম্যানেজার inactive হলে তার প্যাকেজগুলোর নিজস্ব isAvailable ফ্ল্যাগ নষ্ট না হয়েও অটোমেটিক হাইড থাকে।
  const activeManagerIds = await User.distinct("_id", {
    role: "manager",
    isActive: true,
  });

  if (activeManagerIds.length === 0) {
    return {
      packages: [],
      meta: {
        page: query.page,
        limit: query.limit,
        total: 0,
        totalPages: 0,
      },
    };
  }

  const filter: Record<string, unknown> = {
    isArchived: false,
    isAvailable: true,
    managerId: { $in: activeManagerIds },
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

  return executePaginatedPackageQuery(
    filter,
    query.sort,
    query.page,
    query.limit,
  );
}

/**
 * ম্যানেজারের নিজের সব প্যাকেজের (Available, Unavailable ও Archived-সহ) তালিকা আনে।
 */
async function getManagerPackages(
  managerId: string,
  query: ManagerPackagesQueryInput,
): Promise<PackageListResult> {
  const filter = buildManageFilter({ ...query, managerId });
  return executePaginatedPackageQuery(
    filter,
    query.sort,
    query.page,
    query.limit,
  );
}

/**
 * অ্যাডমিন মডারেশনের জন্য সব ম্যানেজারের প্যাকেজ তালিকা (ফিল্টার ও পেজিনেশনসহ) আনে।
 */
async function getAllPackagesForAdmin(
  query: AdminPackagesQueryInput,
): Promise<PackageListResult> {
  const filter = buildManageFilter(query);
  return executePaginatedPackageQuery(
    filter,
    query.sort,
    query.page,
    query.limit,
  );
}

/**
 * আইডি অনুযায়ী একটি পাবলিক ক্যাটারিং প্যাকেজের বিস্তারিত তথ্য ও ম্যানেজারের নিরাপদ পাবলিক প্রোফাইল রিটার্ন করে।
 * প্যাকেজ না থাকলে, আর্কাইভড/অনুপলব্ধ হলে বা এর ম্যানেজার inactive/non-manager হলে 404 এরর দেয়।
 */
async function getPublicPackageById(id: string): Promise<IPublicPackageDetail> {
  // TODO: সিকিউরিটি ধাপে owner manager/admin-এর জন্য আর্কাইভড ভিউ যুক্ত হবে।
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

  // এক কুয়েরিতেই ম্যানেজার অ্যাক্টিভ কি না যাচাই ও নিরাপদ পাবলিক ফিল্ড সংগ্রহ করা হচ্ছে
  // (প্রাইভেসির জন্য email বা phone সিলেক্ট করা হয় না)
  const managerDoc = await User.findOne({
    _id: packageDoc.managerId,
    role: "manager",
    isActive: true,
  })
    .select(
      "_id name image businessName businessDescription businessImage address",
    )
    .lean<PublicPackageManager | null>();

  if (!managerDoc) {
    throw new AppError(404, "Package not found.");
  }

  return {
    ...packageDoc,
    manager: managerDoc,
  };
}

/**
 * আইডি অনুযায়ী বিদ্যমান ক্যাটারিং প্যাকেজ ও এম্বেডেড menuItems আপডেট করে।
 * নতুন categoryId পাঠানো হলে সেটি অ্যাক্টিভ আছে কি না তা আগে যাচাই করে নেয়।
 */
async function updatePackage(
  id: string,
  payload: UpdatePackageInput,
  actor: AuthenticatedUser,
): Promise<IPopulatedPackage> {
  const packageDoc = await Package.findById(id);

  if (!packageDoc) {
    throw new AppError(404, "Package not found.");
  }

  // অ্যাডমিন ছাড়া অন্য কোনো ম্যানেজার অন্যের প্যাকেজ পরিবর্তন করতে পারবে না
  if (actor.role !== "admin" && !packageDoc.managerId.equals(actor.id)) {
    throw new AppError(403, "You can only update your own catering packages.");
  }

  // isFeatured শুধু অ্যাডমিন পরিবর্তন করতে পারবে
  if (payload.isFeatured !== undefined && actor.role !== "admin") {
    throw new AppError(
      403,
      "Only administrators can update featured status.",
    );
  }

  if (payload.categoryId !== undefined) {
    const categoryExists = await Category.exists({
      _id: payload.categoryId,
      isActive: true,
    });

    if (!categoryExists) {
      throw new AppError(
        404,
        "Selected category does not exist or is inactive.",
      );
    }

    packageDoc.categoryId = new Types.ObjectId(payload.categoryId);
  }

  if (payload.name !== undefined) {
    packageDoc.name = payload.name;
  }
  if (payload.description !== undefined) {
    packageDoc.description = payload.description;
  }
  if (payload.image !== undefined) {
    packageDoc.image = payload.image;
  }
  if (payload.pricePerPerson !== undefined) {
    packageDoc.pricePerPerson = payload.pricePerPerson;
  }
  if (payload.minGuestCount !== undefined) {
    packageDoc.minGuestCount = payload.minGuestCount;
  }
  if (payload.isAvailable !== undefined) {
    packageDoc.isAvailable = payload.isAvailable;
  }
  if (payload.isFeatured !== undefined) {
    packageDoc.isFeatured = payload.isFeatured;
  }
  if (payload.menuItems !== undefined) {
    packageDoc.menuItems = payload.menuItems;
  }
  if (payload.additionalInfo !== undefined) {
    packageDoc.additionalInfo = payload.additionalInfo;
  }

  await packageDoc.save();
  await packageDoc.populate<{ categoryId: PopulatedCategorySummary }>(
    "categoryId",
    "name",
  );

  return packageDoc.toObject() as unknown as IPopulatedPackage;
}

/**
 * প্যাকেজ নিরাপদভাবে ডিলিট বা আর্কাইভ করে।
 * এই প্যাকেজের বিপরীতে কোনো বুকিং না থাকলে সম্পূর্ণ ডিলিট (hard delete) করা হয়;
 * আর কোনো বুকিং থাকলে ঐতিহাসিক রেকর্ড সুরক্ষার জন্য soft-archive (isArchived: true ও isAvailable: false) করা হয়।
 */
async function deletePackage(
  id: string,
  actor: AuthenticatedUser,
): Promise<DeletePackageResult> {
  const packageDoc = await Package.findById(id);

  if (!packageDoc) {
    throw new AppError(404, "Package not found.");
  }

  // অ্যাডমিন ছাড়া অন্য কোনো ম্যানেজার অন্যের প্যাকেজ ডিলিট বা আর্কাইভ করতে পারবে না
  if (actor.role !== "admin" && !packageDoc.managerId.equals(actor.id)) {
    throw new AppError(403, "You can only delete your own catering packages.");
  }

  const hasExistingBookings = await Booking.exists({
    packageId: packageDoc._id,
  });

  if (!hasExistingBookings) {
    const deletedSnapshot = packageDoc.toObject();
    await packageDoc.deleteOne();

    return {
      package: deletedSnapshot,
      mode: "deleted",
      alreadyArchived: false,
    };
  }

  if (packageDoc.isArchived) {
    return {
      package: packageDoc.toObject(),
      mode: "archived",
      alreadyArchived: true,
    };
  }

  packageDoc.isArchived = true;
  packageDoc.isAvailable = false;
  await packageDoc.save();

  return {
    package: packageDoc.toObject(),
    mode: "archived",
    alreadyArchived: false,
  };
}

// প্যাকেজ সংক্রান্ত বিজনেস লজিক একসাথে এক্সপোর্ট করা হলো
export const packageService = {
  createPackage,
  getPublicPackages,
  getPublicPackageById,
  getManagerPackages,
  getAllPackagesForAdmin,
  updatePackage,
  deletePackage,
};
