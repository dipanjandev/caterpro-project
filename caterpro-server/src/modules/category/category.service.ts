import { Category, type ICategory } from "./category.model.js";

/**
 * পাবলিক ভিউয়ের জন্য ডাটাবেস থেকে সব অ্যাক্টিভ ক্যাটাগরি খুঁজে আনে:
 * শুধুমাত্র isActive: true ক্যাটাগরিগুলো নামের বর্ণানুক্রমিক (A-Z) ক্রমে রিটার্ন করে।
 */
async function getActiveCategories(): Promise<ICategory[]> {
  return Category.find({ isActive: true }).sort({ name: 1 }).lean();
}

// ক্যাটাগরি সংক্রান্ত বিজনেস লজিক একসাথে এক্সপোর্ট করা হলো
export const categoryService = {
  getActiveCategories,
};
