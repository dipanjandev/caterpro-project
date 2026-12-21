import type { Metadata } from "next"

import { UserProfileView } from "@/components/dashboard/UserProfileView"

export const metadata: Metadata = {
  title: "Profile — Customer Dashboard — CaterPro",
}

/**
 * কাস্টমার ড্যাশবোর্ডের Profile পেজ:
 * লগইন করা কাস্টমারের ব্যক্তিগত ও যোগাযোগের তথ্য দেখায়।
 */
export default function CustomerProfilePage() {
  return (
    <UserProfileView
      title="Profile"
      description="View your account details and contact information."
    />
  )
}
