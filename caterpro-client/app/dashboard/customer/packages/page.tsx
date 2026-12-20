import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Browse Packages — Customer Dashboard — CaterPro",
}

/**
 * কাস্টমার ড্যাশবোর্ডের Browse Packages প্লেসহোল্ডার পেজ।
 */
export default function CustomerPackagesPage() {
  return (
    <h1 className="font-heading text-2xl font-semibold text-foreground">
      Browse Packages
    </h1>
  )
}
