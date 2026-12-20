import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Profile — Customer Dashboard — CaterPro",
}

/**
 * কাস্টমার ড্যাশবোর্ডের Profile প্লেসহোল্ডার পেজ।
 */
export default function CustomerProfilePage() {
  return (
    <h1 className="font-heading text-2xl font-semibold text-foreground">
      Profile
    </h1>
  )
}
