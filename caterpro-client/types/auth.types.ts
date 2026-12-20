/**
 * সিস্টেমে থাকা তিনটি অনুমোদিত ইউজার রোল।
 * এই টাইপ দিয়েই ড্যাশবোর্ড লিংক ও রোলভিত্তিক UI নিয়ন্ত্রণ করা হয়।
 */
export type UserRole = "customer" | "manager" | "admin"

/**
 * ন্যাভবার ও শেয়ার্ড UI-তে লগইন করা ইউজারের প্রয়োজনীয় তথ্য দেখানোর টাইপ।
 */
export interface NavUser {
  name: string
  email: string
  role: UserRole
  image: string | null
}
