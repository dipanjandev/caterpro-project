import type { Metadata } from "next"

import { UserProfileView } from "@/components/dashboard/UserProfileView"

export const metadata: Metadata = {
  title: "Business Profile — Manager Dashboard — CaterPro",
}

/**
 * ম্যানেজার ড্যাশবোর্ডের Business Profile পেজ:
 * লগইন করা ম্যানেজারের ব্যক্তিগত তথ্য ও ক্যাটারিং ব্যবসার তথ্য দেখায়।
 */
export default function ManagerProfilePage() {
  return (
    <UserProfileView
      title="Business Profile"
      description="View your account details and catering business information."
      showBusinessSection
    />
  )
}
