/**
 * ব্যাকএন্ড থেকে আসা ক্যাটাগরির ন্যূনতম অপশন টাইপ (সিলেক্ট ড্রপডাউন ও ফিল্টারে ব্যবহারের জন্য)।
 */
export interface CategoryOption {
  _id: string
  name: string
}

/**
 * অ্যাডমিন ড্যাশবোর্ড ও বিস্তারিত ভিউয়ে ব্যবহৃত পূর্ণ ক্যাটারিং ক্যাটাগরি টাইপ।
 */
export interface Category extends CategoryOption {
  description?: string
  image?: string
  icon?: string
  isActive: boolean
  createdAt?: string
  updatedAt?: string
}

/**
 * DELETE /api/v1/categories/:id রেসপন্স ডেটা টাইপ:
 * প্যাকেজ যুক্ত থাকলে deleted: false (শুধু ডিঅ্যাক্টিভেট) এবং না থাকলে deleted: true হয়।
 */
export interface DeleteCategoryResult {
  category: Category
  deleted: boolean
}
