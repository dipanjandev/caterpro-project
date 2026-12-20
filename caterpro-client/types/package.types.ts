/**
 * POST /api/v1/packages সফল হলে ব্যাকএন্ড থেকে প্রাপ্ত তৈরি হওয়া প্যাকেজের সংক্ষিপ্ত ডেটা।
 */
export interface CreatedPackageData {
  _id: string
  name: string
}
