import type { Metadata } from "next"
import { Clock, Mail, MapPin, Phone } from "lucide-react"

import { ContactForm } from "@/components/contact/ContactForm"
import { RevealOnScroll } from "@/components/home/RevealOnScroll"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

// Contact পেজের SEO মেটাডেটা
export const metadata: Metadata = {
  title: "Contact Us | CaterPro",
  description:
    "Reach out to the CaterPro team for event catering questions, booking support, or partner manager authorization.",
}

// Footer-এর যোগাযোগের তথ্যের সাথে মিল রেখে একক তালিকা
const CONTACT_DETAILS = [
  {
    title: "Location",
    value: "Madhyanagar Bazar, Sunamganj.",
    href: undefined,
    Icon: MapPin,
  },
  {
    title: "Phone",
    value: "+880 1716-164345",
    href: "tel:+8801716164345",
    Icon: Phone,
  },
  {
    title: "Email",
    value: "dipanjan.shirso@gmail.com",
    href: "mailto:dipanjan.shirso@gmail.com",
    Icon: Mail,
  },
  {
    title: "Support Hours",
    value: "Saturday – Thursday, 9:00 AM – 8:00 PM",
    href: undefined,
    Icon: Clock,
  },
] as const

/**
 * পাবলিক Contact Us পেজ (`/contact`, Server Component)।
 * যোগাযোগের তথ্য (Footer-এর সাথে সামঞ্জস্যপূর্ণ) এবং আলাদা Client Component
 * হিসেবে ভ্যালিডেটেড `ContactForm` প্রদর্শন করে।
 */
export default function ContactPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-28 pb-12 sm:px-6 lg:px-8 lg:pt-32 lg:pb-16">
      <RevealOnScroll>
        <div className="mx-auto mb-12 max-w-2xl space-y-3 text-center">
          <p className="text-xs font-semibold tracking-widest text-gold uppercase">
            Get In Touch
          </p>
          <h1 className="font-heading text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Contact CaterPro
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            Have a question about a catering package, need help with a booking,
            or want to request catering partner access? Send us a message or
            reach out directly.
          </p>
        </div>
      </RevealOnScroll>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* বাম পাশে সরাসরি যোগাযোগের তথ্য */}
        <div className="space-y-4 lg:col-span-5">
          {CONTACT_DETAILS.map(({ title, value, href, Icon }, index) => (
            <RevealOnScroll key={title} delay={index * 0.05}>
              <Card className="rounded-xl bg-card py-0 shadow-sm ring-1 ring-border">
                <CardContent className="flex items-start gap-4 p-5">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-primary ring-1 ring-primary/15">
                    <Icon
                      className="size-5"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <h2 className="text-xs font-semibold tracking-wider text-gold uppercase">
                      {title}
                    </h2>
                    {href ? (
                      <a
                        href={href}
                        className="block truncate text-sm font-medium text-foreground transition-colors hover:text-primary sm:text-base"
                      >
                        {value}
                      </a>
                    ) : (
                      <p className="text-sm font-medium text-foreground sm:text-base">
                        {value}
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </RevealOnScroll>
          ))}

          <RevealOnScroll delay={0.2}>
            <Card className="rounded-xl bg-accent/55 py-0 shadow-sm ring-1 ring-primary/15">
              <CardContent className="space-y-1.5 p-5">
                <h2 className="font-heading text-lg font-semibold text-foreground">
                  Catering Partner Authorization
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  New accounts start as Customer by default for security. If
                  you run a catering business and want Manager access, share
                  your business details in the form.
                </p>
              </CardContent>
            </Card>
          </RevealOnScroll>
        </div>

        {/* ডান পাশে মেসেজ ফর্ম */}
        <RevealOnScroll delay={0.08} className="lg:col-span-7">
          <Card className="rounded-xl bg-card py-0 shadow-sm ring-1 ring-border">
            <CardHeader className="border-b border-border px-6 py-5">
              <CardTitle className="font-heading text-2xl font-semibold text-foreground">
                Send Us a Message
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Fill in the details below and our team will review your inquiry.
              </p>
            </CardHeader>
            <CardContent className="px-6 py-6">
              <ContactForm />
            </CardContent>
          </Card>
        </RevealOnScroll>
      </div>
    </section>
  )
}
