import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Business Profile — Manager Dashboard — CaterPro",
}

/**
 * ম্যানেজার ড্যাশবোর্ডের Business Profile প্লেসহোল্ডার পেজ।
 */
export default function ManagerProfilePage() {
  return (
    <h1 className="font-heading text-2xl font-semibold text-foreground">
      Business Profile
    </h1>
  )
}
