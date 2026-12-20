import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "All Packages — Admin Dashboard — CaterPro",
}

/**
 * অ্যাডমিন ড্যাশবোর্ডের All Packages প্লেসহোল্ডার পেজ।
 */
export default function AdminPackagesPage() {
  return (
    <h1 className="font-heading text-2xl font-semibold text-foreground">
      All Packages
    </h1>
  )
}
