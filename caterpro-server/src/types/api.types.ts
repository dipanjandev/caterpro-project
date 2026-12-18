/**
 * API-এর প্রতিটি এরর আইটেমের স্ট্যান্ডার্ড গঠন।
 */
export interface ApiErrorDetail {
  path?: string;
  message: string;
}

/**
 * পেজিনেশন মেটাডাটার স্ট্যান্ডার্ড গঠন।
 */
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/**
 * সফল API রেসপন্সের স্ট্যান্ডার্ড এনভেলপ।
 */
export interface ApiSuccessResponse<T = unknown> {
  success: true;
  message: string;
  data?: T;
  meta?: PaginationMeta;
}

/**
 * ব্যর্থ API রেসপন্সের স্ট্যান্ডার্ড এনভেলপ।
 */
export interface ApiErrorResponse {
  success: false;
  message: string;
  errorDetails?: ApiErrorDetail[];
}
