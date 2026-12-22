/**
 * POST /api/v1/packages সফল হলে ব্যাকএন্ড থেকে প্রাপ্ত তৈরি হওয়া প্যাকেজের সংক্ষিপ্ত ডেটা।
 */
export interface CreatedPackageData {
  _id: string
  name: string
}

/**
 * DELETE /api/v1/packages/:id সফল হলে ব্যাকএন্ড থেকে প্রাপ্ত আর্কাইভ/ডিলিট রেসপন্স ডেটা।
 */
export interface DeletePackageData {
  package: Omit<CateringPackage, "categoryId"> & { categoryId: string }
  mode: "archived" | "deleted"
  alreadyArchived: boolean
}

/**
 * প্যাকেজের ভেতরে এম্বেডেড প্রতিটি মেনু আইটেমের টাইপ।
 * সার্ভারের IMenuItem স্কিমার JSON ফরম্যাটের সাথে মিলিয়ে রাখা হয়েছে।
 */
export interface MenuItem {
  _id?: string
  name: string
  description?: string
  foodCategory: string
  image?: string
}

/**
 * প্যাকেজ তালিকা ও ডিটেইলস রেসপন্সে populate হয়ে আসা ক্যাটাগরির সংক্ষিপ্ত টাইপ।
 */
export interface PopulatedCategory {
  _id: string
  name: string
}

/**
 * GET /api/v1/packages রুটে ব্যাকএন্ড যে সর্টিং অপশনগুলো সমর্থন করে তার টাইপ।
 */
export type PackageSortOption = "price_asc" | "price_desc"

/**
 * GET /api/v1/packages/:id রেসপন্সে প্রাপ্ত ম্যানেজারের নিরাপদ পাবলিক প্রোফাইল তথ্য।
 * প্রাইভেসি রক্ষায় এখানে email বা phone কখনো থাকে না।
 */
export interface PublicPackageManager {
  _id: string
  name: string
  image?: string
  businessName?: string
  businessDescription?: string
  businessImage?: string
  address?: string
}

/**
 * GET /api/v1/packages এবং GET /api/v1/packages/:id থেকে প্রাপ্ত ক্যাটারিং প্যাকেজের পূর্ণ টাইপ।
 * MongoDB-এর ObjectId ও Date মানগুলো JSON রেসপন্সে string হিসেবে আসে।
 */
export interface CateringPackage {
  _id: string
  managerId: string
  manager?: PublicPackageManager
  categoryId: PopulatedCategory
  name: string
  description: string
  image: string
  pricePerPerson: number
  minGuestCount: number
  isAvailable: boolean
  isArchived: boolean
  isFeatured: boolean
  menuItems: MenuItem[]
  additionalInfo?: string
  createdAt?: string
  updatedAt?: string
}
