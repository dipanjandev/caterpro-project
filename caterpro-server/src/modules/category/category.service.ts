import { AppError } from "../../utils/AppError.js";
import { Package } from "../package/package.model.js";
import { Category, type ICategory } from "./category.model.js";
import {
  type CreateCategoryInput,
  type GetCategoriesQueryInput,
  type UpdateCategoryInput,
} from "./category.validation.js";

export interface DeleteCategoryResult {
  category: ICategory;
  deleted: boolean;
}

/**
 * সার্চ টেক্সট বা নামে থাকা বিশেষ রেজেক্স অক্ষরগুলো এস্কেপ করে,
 * যাতে নিরাপদভাবে case-insensitive ম্যাচিং চালানো যায়।
 */
function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * একই নামের (case-insensitive) ক্যাটাগরি আগে থেকে আছে কি না তা যাচাই করে।
 * থাকলে 409 Conflict এরর থ্রো করে, যাতে "Wedding" এবং "wedding" আলাদাভাবে তৈরি না হয়।
 */
async function ensureUniqueCategoryName(
  name: string,
  excludeCategoryId?: string,
): Promise<void> {
  const filter: Record<string, unknown> = {
    name: new RegExp(`^${escapeRegex(name)}$`, "i"),
  };

  if (excludeCategoryId) {
    filter._id = { $ne: excludeCategoryId };
  }

  const existingCategory = await Category.exists(filter);

  if (existingCategory) {
    throw new AppError(409, "A category with this name already exists.");
  }
}

/**
 * ক্যাটাগরির তালিকা খুঁজে আনে:
 * পাবলিক কলারদের জন্য ডিফল্টভাবে শুধু isActive: true দেখায়;
 * includeInactive=true দিলে অ্যাডমিন সব (active/inactive) ক্যাটাগরি ও স্ট্যাটাস ফিল্টার দেখতে পারে।
 */
async function getCategories(
  query: GetCategoriesQueryInput,
): Promise<ICategory[]> {
  const filter: Record<string, unknown> = {};

  if (query.includeInactive === "true") {
    if (query.isActive !== undefined) {
      filter.isActive = query.isActive === "true";
    }
  } else {
    filter.isActive = true;
  }

  if (query.search) {
    const safePattern = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [{ name: safePattern }, { description: safePattern }];
  }

  return Category.find(filter).sort({ name: 1 }).lean();
}

/**
 * অ্যাডমিনের মাধ্যমে নতুন একটি ক্যাটারিং ক্যাটাগরি তৈরি করে।
 * খালি অপশনাল স্ট্রিং বাদ দিয়ে পরিষ্কার ডকুমেন্ট সংরক্ষণ করে।
 */
async function createCategory(
  payload: CreateCategoryInput,
): Promise<ICategory> {
  await ensureUniqueCategoryName(payload.name);

  const categoryData: Partial<ICategory> = {
    name: payload.name,
    isActive: payload.isActive,
  };

  if (payload.description) {
    categoryData.description = payload.description;
  }
  if (payload.image) {
    categoryData.image = payload.image;
  }
  if (payload.icon) {
    categoryData.icon = payload.icon;
  }

  const created = await Category.create(categoryData);
  const category = await Category.findById(created._id).lean();

  if (!category) {
    throw new AppError(500, "Failed to retrieve created category.");
  }

  return category;
}

/**
 * অ্যাডমিনের মাধ্যমে বিদ্যমান একটি ক্যাটাগরি আপডেট বা Active/Inactive টগল করে।
 * অপশনাল ফিল্ডে খালি স্ট্রিং ("") পাঠালে সেটি $unset করে পরিষ্কারভাবে মুছে দেয়।
 */
async function updateCategory(
  categoryId: string,
  payload: UpdateCategoryInput,
): Promise<ICategory> {
  const existingCategory = await Category.exists({ _id: categoryId });

  if (!existingCategory) {
    throw new AppError(404, "Category not found.");
  }

  if (payload.name !== undefined) {
    await ensureUniqueCategoryName(payload.name, categoryId);
  }

  const setFields: Partial<Record<keyof UpdateCategoryInput, string | boolean>> =
    {};
  const unsetFields: Partial<Record<keyof UpdateCategoryInput, 1>> = {};

  const entries = Object.entries(payload) as [
    keyof UpdateCategoryInput,
    string | boolean | undefined,
  ][];

  for (const [key, value] of entries) {
    if (value === undefined) {
      continue;
    }

    // অপশনাল টেক্সট ফিল্ডে "" পাঠালে ডাটাবেস থেকে ফিল্ডটি পরিষ্কারভাবে মুছে ফেলা হয়
    if (
      (key === "description" || key === "image" || key === "icon") &&
      value === ""
    ) {
      unsetFields[key] = 1;
    } else {
      setFields[key] = value;
    }
  }

  const updateQuery: {
    $set?: Partial<Record<keyof UpdateCategoryInput, string | boolean>>;
    $unset?: Partial<Record<keyof UpdateCategoryInput, 1>>;
  } = {};

  if (Object.keys(setFields).length > 0) {
    updateQuery.$set = setFields;
  }
  if (Object.keys(unsetFields).length > 0) {
    updateQuery.$unset = unsetFields;
  }

  const updatedCategory = await Category.findByIdAndUpdate(
    categoryId,
    updateQuery,
    {
      returnDocument: "after",
      runValidators: true,
    },
  ).lean();

  if (!updatedCategory) {
    throw new AppError(404, "Category not found.");
  }

  return updatedCategory;
}

/**
 * অ্যাডমিনের মাধ্যমে নিরাপদ ক্যাটাগরি ডিলিট বা ডিঅ্যাক্টিভেট:
 * কোনো প্যাকেজে (আর্কাইভডসহ) এই ক্যাটাগরি ব্যবহৃত থাকলে রেফারেন্স ভাঙা আটকাতে hard-delete না করে
 * isActive: false করে দেয়। কোনো প্যাকেজ না থাকলে স্থায়ীভাবে মুছে ফেলে।
 */
async function deleteCategory(
  categoryId: string,
): Promise<DeleteCategoryResult> {
  const existingCategory = await Category.findById(categoryId).lean();

  if (!existingCategory) {
    throw new AppError(404, "Category not found.");
  }

  const hasLinkedPackages = await Package.exists({ categoryId });

  if (hasLinkedPackages) {
    const deactivatedCategory = await Category.findByIdAndUpdate(
      categoryId,
      { $set: { isActive: false } },
      { returnDocument: "after", runValidators: true },
    ).lean();

    if (!deactivatedCategory) {
      throw new AppError(404, "Category not found.");
    }

    return {
      category: deactivatedCategory,
      deleted: false,
    };
  }

  const deletedCategory = await Category.findByIdAndDelete(categoryId).lean();

  if (!deletedCategory) {
    throw new AppError(404, "Category not found.");
  }

  return {
    category: deletedCategory,
    deleted: true,
  };
}

// ক্যাটাগরি সংক্রান্ত বিজনেস লজিক একসাথে এক্সপোর্ট করা হলো
export const categoryService = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
