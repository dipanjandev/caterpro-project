/**
 * ব্যাকএন্ড API-এর প্রতিটি ভ্যালিডেশন বা ফিল্ড এররের স্ট্যান্ডার্ড গঠন।
 * সার্ভারের src/types/api.types.ts-এর সাথে মিলিয়ে রাখা হয়েছে।
 */
export interface ApiErrorDetail {
  path?: string
  message: string
}

/**
 * পেজিনেটেড API রেসপন্সের মেটাডাটার স্ট্যান্ডার্ড গঠন।
 * সার্ভারের src/types/api.types.ts-এর PaginationMeta-এর সাথে মিলিয়ে রাখা হয়েছে।
 */
export interface PaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

/**
 * ব্যাকএন্ড API রেসপন্সের স্ট্যান্ডার্ড এনভেলপ টাইপ।
 * সফল ও ব্যর্থ উভয় রেসপন্স নিরাপদভাবে হ্যান্ডেল করতে জেনেরিক T ব্যবহৃত হয়।
 */
export interface ApiResponse<T> {
  success: boolean
  message: string
  data?: T
  meta?: PaginationMeta
  errorDetails?: ApiErrorDetail[]
}

/**
 * POST /api/v1/upload (ImgBB) থেকে পাওয়া আপলোডকৃত ছবির ডেটা টাইপ।
 */
export interface UploadedImageData {
  url: string
}
