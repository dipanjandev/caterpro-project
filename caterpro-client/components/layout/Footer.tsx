import Link from "next/link"
import { Mail, MapPin, Phone, ShieldCheck } from "lucide-react"

import { BrandLogo } from "@/components/layout/BrandLogo"
import { NewsletterForm } from "@/components/layout/NewsletterForm"
import { Separator } from "@/components/ui/separator"

interface FooterLinkItem {
  label: string
  href: string
}

// পাবলিক পেজগুলোর কুইক লিংক তালিকা (NavBar-এর সাথে সামঞ্জস্যপূর্ণ)
const QUICK_LINKS: readonly FooterLinkItem[] = [
  { label: "Home", href: "/" },
  { label: "Packages", href: "/packages" },
  { label: "About Us", href: "/about" },
  { label: "Contact", href: "/contact" },
]

// অ্যাকাউন্ট ও পোর্টাল লিংক তালিকা
const ACCOUNT_LINKS: readonly FooterLinkItem[] = [
  { label: "Sign In", href: "/login" },
  { label: "Create Account", href: "/register" },
  { label: "Customer Dashboard", href: "/dashboard/customer" },
  { label: "Partner Portal", href: "/dashboard/manager" },
]

/**
 * নতুন X (আগের Twitter) ব্র্যান্ড লোগো।
 * DESIGN.md অনুযায়ী পুরোনো পাখি আইকনের বদলে X লোগোটি কাস্টম SVG হিসেবে রাখা হয়েছে,
 * কারণ `lucide-react`-এ আধুনিক X ব্র্যান্ড লোগো নেই।
 */
function XLogoIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className="size-4"
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  )
}

/**
 * Facebook ব্র্যান্ড লোগো (`lucide-react`-এ না থাকায় কাস্টম SVG ফলব্যাক)।
 */
function FacebookLogoIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className="size-4"
    >
      <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.5-1.5h1.7V4.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4.1 1.5-4.1 4.2V11H7.5v3h2.7v8z" />
    </svg>
  )
}

/**
 * Instagram ব্র্যান্ড লোগো (`lucide-react`-এ না থাকায় কাস্টম SVG ফলব্যাক)।
 */
function InstagramLogoIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-4"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  )
}

/**
 * LinkedIn ব্র্যান্ড লোগো (`lucide-react`-এ না থাকায় কাস্টম SVG ফলব্যাক)।
 */
function LinkedInLogoIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className="size-4"
    >
      <path d="M6.94 8.5A1.94 1.94 0 1 1 6.94 4.62a1.94 1.94 0 0 1 0 3.88zM5.25 9.95h3.38V20H5.25zM10.75 9.95h3.24v1.37h.05c.45-.86 1.56-1.76 3.21-1.76 3.43 0 4.06 2.26 4.06 5.19V20h-3.38v-4.65c0-1.11-.02-2.54-1.55-2.54-1.55 0-1.79 1.21-1.79 2.46V20h-3.38z" />
    </svg>
  )
}

// সোশ্যাল লিংক তালিকা
const SOCIAL_LINKS = [
  {
    label: "Follow CaterPro on X",
    href: "https://x.com/dipanjon11",
    Icon: XLogoIcon,
  },
  {
    label: "Follow CaterPro on Facebook",
    href: "https://facebook.com/shirso21",
    Icon: FacebookLogoIcon,
  },
  {
    label: "Follow CaterPro on Instagram",
    href: "https://www.instagram.com/shirso_roy",
    Icon: InstagramLogoIcon,
  },
  {
    label: "Connect with CaterPro on LinkedIn",
    href: "https://www.linkedin.com/in/dipanjandev",
    Icon: LinkedInLogoIcon,
  },
] as const

/**
 * পাবলিক পেজগুলোর (`(main)` রুট গ্রুপ) শেয়ার্ড ফুটার (Server Component)।
 * ব্র্যান্ড পরিচিতি, কুইক লিংক, যোগাযোগের তথ্য, নতুন X লোগোসহ সোশ্যাল লিংক
 * এবং আলাদা Client Component হিসেবে নিউজলেটার সাবস্ক্রিপশন ফর্ম এতে যুক্ত করা হয়েছে।
 */
export function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="border-t border-border bg-card">
      {/* ফুটারের উপরে সূক্ষ্ম ব্র্যান্ড অ্যাকসেন্ট লাইন */}
      <div
        aria-hidden="true"
        className="h-0.5 w-full bg-linear-to-r from-primary/15 via-primary/65 to-gold/45"
      />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* ব্র্যান্ড পরিচিতি ও সোশ্যাল লিংক */}
          <div className="space-y-4 lg:col-span-4">
            <BrandLogo />
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              Curated wedding, corporate, and private event catering with
              transparent per-person pricing. Book effortlessly and pay in full
              after your event is completed.
            </p>
            <div className="flex items-center gap-2 pt-1">
              {SOCIAL_LINKS.map(({ label, href, Icon }) => (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="flex size-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors outline-none hover:border-primary/40 hover:bg-accent hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Icon />
                </a>
              ))}
            </div>
          </div>

          {/* কুইক লিংকস */}
          <div className="space-y-4 lg:col-span-2">
            <h2 className="font-heading text-base font-semibold text-foreground">
              Quick Links
            </h2>
            <ul className="space-y-2.5">
              {QUICK_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="rounded text-sm text-muted-foreground transition-colors outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* অ্যাকাউন্ট ও ড্যাশবোর্ড লিংকস */}
          <div className="space-y-4 lg:col-span-2">
            <h2 className="font-heading text-base font-semibold text-foreground">
              Account
            </h2>
            <ul className="space-y-2.5">
              {ACCOUNT_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="rounded text-sm text-muted-foreground transition-colors outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* যোগাযোগের তথ্য ও নিউজলেটার সাবস্ক্রিপশন */}
          <div className="space-y-5 lg:col-span-4">
            <div className="space-y-3">
              <h2 className="font-heading text-base font-semibold text-foreground">
                Contact &amp; Updates
              </h2>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2.5">
                  <MapPin
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>Madhyanagar Bazar, Sunamganj.</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Phone
                    className="size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <a
                    href="tel:+8801716164345"
                    className="transition-colors hover:text-primary"
                  >
                    +880 1716-164345
                  </a>
                </li>
                <li className="flex items-center gap-2.5">
                  <Mail
                    className="size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <a
                    href="mailto:dipanjan.shirso@gmail.com"
                    className="transition-colors hover:text-primary"
                  >
                    dipanjan.shirso@gmail.com
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5 rounded-xl border border-border bg-background/70 p-4">
              <p className="text-sm font-semibold text-foreground">
                Subscribe to our newsletter
              </p>
              <NewsletterForm />
            </div>
          </div>
        </div>

        <Separator className="my-8" />

        {/* কপিরাইট ও ট্রাস্ট বার */}
        <div className="flex flex-col items-center justify-between gap-3 text-center text-xs text-muted-foreground sm:flex-row sm:text-left">
          <p>&copy; {currentYear} CaterPro. All rights reserved.</p>
          <p className="inline-flex items-center gap-1.5 font-medium text-foreground/80">
            <ShieldCheck className="size-4 text-gold" aria-hidden="true" />
            Fixed per-person pricing &middot; Pay after event completion
          </p>
        </div>
      </div>
    </footer>
  )
}
