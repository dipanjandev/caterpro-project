/**
 * পাবলিক রিভিউ ও টেস্টিমোনিয়ালে populate হয়ে আসা কাস্টমারের সংক্ষিপ্ত ও নিরাপদ টাইপ।
 * ব্যক্তিগত ইমেইল/ফোন এখানে কখনো রাখা হয় না।
 */
export interface ReviewCustomerSummary {
  _id: string
  name: string
  image?: string
}

/**
 * টেস্টিমোনিয়ালে populate হয়ে আসা প্যাকেজের সংক্ষিপ্ত টাইপ।
 */
export interface ReviewPackageSummary {
  _id: string
  name: string
}

/**
 * টেস্টিমোনিয়ালে populate হয়ে আসা বুকিংয়ের সংক্ষিপ্ত টাইপ।
 */
export interface ReviewBookingSummary {
  _id: string
  eventType: string
}

/**
 * GET /api/v1/reviews/package/:packageId থেকে প্রাপ্ত প্রতিটি রিভিউয়ের টাইপ।
 */
export interface PackageReview {
  _id: string
  bookingId: string
  packageId: string
  customerId: ReviewCustomerSummary
  rating: number
  comment: string
  createdAt?: string
  updatedAt?: string
}

/**
 * প্যাকেজ রিভিউয়ের গড় রেটিং ও মোট রিভিউ সংখ্যার সারসংক্ষেপ টাইপ।
 */
export interface PackageReviewSummary {
  averageRating: number
  totalReviews: number
}

/**
 * GET /api/v1/reviews/package/:packageId রেসপন্সের মূল ডেটা টাইপ।
 */
export interface PackageReviewsData {
  reviews: PackageReview[]
  summary: PackageReviewSummary
}

/**
 * GET /api/v1/reviews/testimonials থেকে প্রাপ্ত হোম পেজ টেস্টিমোনিয়ালের টাইপ।
 */
export interface Testimonial {
  _id: string
  bookingId: ReviewBookingSummary
  packageId: ReviewPackageSummary
  customerId: ReviewCustomerSummary
  rating: number
  comment: string
  createdAt?: string
  updatedAt?: string
}
