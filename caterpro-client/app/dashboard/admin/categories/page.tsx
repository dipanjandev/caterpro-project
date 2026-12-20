import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Categories — Admin Dashboard — CaterPro",
}

/**
 * অ্যাডমিন ড্যাশবোর্ডের Categories প্লেসহোল্ডার পেজ।
 */
export default function AdminCategoriesPage() {
  return (
    <h1 className="font-heading text-2xl font-semibold text-foreground">
      Categories
    </h1>
  )
}
