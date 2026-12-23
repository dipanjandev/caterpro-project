"use client"

import { type PointerEvent, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  MotionConfig,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from "motion/react"
import { ArrowRight, Sparkles } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

// সব এন্ট্রান্স ও হোভার ট্রানজিশনের জন্য একই মসৃণ ইজিং কার্ভ
const HERO_EASE = [0.22, 1, 0.36, 1] as const

interface CollagePhoto {
  id: string
  src: string
  alt: string
  label: string
  floatDuration: number
  floatDelay: number
  floatDistance: number
  offsetClass?: string
}

// ডান পাশের ২×২ ইন্টারঅ্যাক্টিভ কোলাজের ৪টি লোকাল ক্যাটারিং ছবি
const COLLAGE_PHOTOS: readonly CollagePhoto[] = [
  {
    id: "wedding",
    src: "/images/hero-wedding-buffet.jpg",
    alt: "Royal wedding catering buffet with brass chafing dishes and warm candles",
    label: "Wedding Buffet",
    floatDuration: 4.8,
    floatDelay: 0,
    floatDistance: 7,
  },
  {
    id: "shahi",
    src: "/images/hero-shahi-platter.jpg",
    alt: "Signature Shahi Mutton Kacchi Biryani served in a copper handi",
    label: "Shahi Kacchi",
    floatDuration: 5.4,
    floatDelay: 0.7,
    floatDistance: 8,
    offsetClass: "sm:translate-y-4",
  },
  {
    id: "corporate",
    src: "/images/hero-corporate-dining.jpg",
    alt: "Modern corporate event catering spread with gourmet hors d'oeuvres",
    label: "Corporate Dining",
    floatDuration: 5.1,
    floatDelay: 1.2,
    floatDistance: 6,
  },
  {
    id: "dessert",
    src: "/images/hero-dessert-station.jpg",
    alt: "Elegant catering dessert and mocktail station with saffron firni",
    label: "Dessert Station",
    floatDuration: 5.7,
    floatDelay: 0.4,
    floatDistance: 8,
    offsetClass: "sm:translate-y-4",
  },
]

const TRUST_POINTS: readonly string[] = [
  "Fixed Per-Person Pricing",
  "Curated Embedded Menus",
  "Pay After Service",
]

/**
 * হোম পেজের 90vh স্প্লিট হিরো ব্যানার (`HeroSection`)।
 * - বাম পাশে হেডলাইন, বিবরণ ও CTA বাটন; ডান পাশে ৪টি ছবির ইন্টারঅ্যাক্টিভ কোলাজ।
 * - কোনো ছবিতে মাউস রাখলে সেটি বড় ও পূর্ণ রঙিন হয়, আর বাকিগুলো ছোট ও মেরুন টিন্টে ব্লেন্ড হয়।
 * - লগইন/রেজিস্ট্রেশন পেজের মতো উপরে-ডানে ও নিচে-বামে ২টি শ্যাম্পেইন-গোল্ড সার্কেল ধীরে ঘুরতে থাকে।
 * - লাইন-গ্রিড ব্যাকগ্রাউন্ডের ওপর মাউস নাড়াচাড়া করলে সোনালি গ্লো ও লাইন-হাইলাইট মাউসকে অনুসরণ করে।
 */
export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [isPointerInside, setIsPointerInside] = useState(false)

  // মাউস পজিশন `useMotionValue` দিয়ে রাখা হয়েছে যাতে মাউস নড়লে পুরো কম্পোনেন্ট re-render না হয়
  const rawMouseX = useMotionValue(360)
  const rawMouseY = useMotionValue(260)
  const smoothX = useSpring(rawMouseX, {
    stiffness: 180,
    damping: 26,
    mass: 0.4,
  })
  const smoothY = useSpring(rawMouseY, {
    stiffness: 180,
    damping: 26,
    mass: 0.4,
  })

  const spotlightBg = useMotionTemplate`radial-gradient(380px circle at ${smoothX}px ${smoothY}px, rgba(253, 230, 138, 0.2), rgba(180, 83, 9, 0.14) 42%, transparent 74%)`
  const gridHighlightMask = useMotionTemplate`radial-gradient(280px circle at ${smoothX}px ${smoothY}px, black 0%, rgba(0, 0, 0, 0.45) 45%, transparent 78%)`

  // সেকশনের ভেতরে মাউসের রিলেটিভ অবস্থান বের করে স্পটলাইট আপডেট করা হয়
  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    const rect = sectionRef.current?.getBoundingClientRect()
    if (!rect) return
    rawMouseX.set(event.clientX - rect.left)
    rawMouseY.set(event.clientY - rect.top)
    if (!isPointerInside) {
      setIsPointerInside(true)
    }
  }

  function handlePointerLeave() {
    setIsPointerInside(false)
    setHoveredId(null)
  }

  return (
    <MotionConfig reducedMotion="user">
      <section
        ref={sectionRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative flex min-h-[92svh] w-full items-center overflow-hidden border-b border-gold/30 bg-[linear-gradient(135deg,#4f0a1f_0%,#6b0f2b_42%,#881337_84%,#6b0f2b_100%)] lg:min-h-[92vh]"
      >
        {/* সূক্ষ্ম লাইন-গ্রিড ব্যাকগ্রাউন্ড */}
        <div
          aria-hidden="true"
          className="hero-line-grid pointer-events-none absolute inset-0 opacity-85"
        />

        {/* মাউস যেখানে যাবে সেখানে লাইনগুলো উজ্জ্বল Champagne আভায় জ্বলে উঠবে */}
        <motion.div
          aria-hidden="true"
          style={{
            maskImage: gridHighlightMask,
            WebkitMaskImage: gridHighlightMask,
          }}
          className={cn(
            "hero-line-grid-bright pointer-events-none absolute inset-0 transition-opacity duration-300",
            isPointerInside ? "opacity-100" : "opacity-0"
          )}
        />

        {/* মাউস-ফলোয়িং নরম সোনালি অ্যাম্বিয়েন্ট আলো */}
        <motion.div
          aria-hidden="true"
          style={{ background: spotlightBg }}
          className={cn(
            "pointer-events-none absolute inset-0 transition-opacity duration-300",
            isPointerInside ? "opacity-100" : "opacity-0"
          )}
        />

        {/* উপরে-ডানে ঘূর্ণায়মান Champagne-Gold সার্কেল (লগইন/রেজিস্ট্রেশন স্টাইল) */}
        <div
          aria-hidden="true"
          className="hero-orbit-cw pointer-events-none absolute -top-28 -right-28 size-80 rounded-full border border-amber-300/25 lg:-top-32 lg:-right-28 lg:size-96"
        >
          <span className="absolute inset-4 rounded-full border border-dashed border-amber-200/25" />
          <span className="absolute -top-1.5 left-1/2 size-3 -translate-x-1/2 rounded-full bg-amber-200 shadow-[0_0_16px_rgba(253,230,138,0.9)]" />
          <span className="absolute bottom-6 left-8 size-2 rounded-full bg-amber-300/70" />
        </div>

        {/* নিচে-বামে ঘূর্ণায়মান Champagne-Gold সার্কেল (বিপরীত দিকে ঘুরবে) */}
        <div
          aria-hidden="true"
          className="hero-orbit-ccw pointer-events-none absolute -bottom-36 -left-24 size-96 rounded-full border border-amber-300/20 lg:-bottom-44 lg:-left-28 lg:size-112"
        >
          <span className="absolute inset-5 rounded-full border border-dashed border-amber-200/20" />
          <span className="absolute top-1/2 -right-1.5 size-3 -translate-y-1/2 rounded-full bg-amber-200 shadow-[0_0_16px_rgba(253,230,138,0.85)]" />
          <span className="absolute top-8 left-12 size-2 rounded-full bg-amber-300/65" />
        </div>

        {/* মূল কনটেন্ট: বাম পাশে লেখা ও বাটন, ডান পাশে ২×২ ছবির কোলাজ (ভাসমান fixed ন্যাভবারের নিচে পরিষ্কার জায়গা রাখা হয়েছে) */}
        <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-12 px-4 pt-28 pb-14 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:pt-28 lg:pb-12">
          {/* বাম কলাম: ব্র্যান্ড ব্যাজ, হেডলাইন, বিবরণ ও CTA বাটন */}
          <div className="flex flex-col items-center text-center lg:col-span-6 lg:items-start lg:text-left">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.05, ease: HERO_EASE }}
              className="inline-flex items-center gap-2 rounded-full border border-amber-200/35 bg-primary-foreground/10 px-4 py-1.5 text-xs font-medium tracking-wide text-amber-100 backdrop-blur-xs"
            >
              <Sparkles className="size-3.5 text-amber-200" />
              <span>Weddings &bull; Corporate &bull; Private Events</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.14, ease: HERO_EASE }}
              className="mt-6 font-sans text-4xl font-semibold tracking-tight text-white sm:text-5xl xl:text-[3.65rem] xl:leading-[1.08]"
            >
              Every celebration,
              <br />
              <span className="font-heading font-normal text-amber-100 italic">
                effortlessly
              </span>{" "}
              catered.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.24, ease: HERO_EASE }}
              className="mt-5 max-w-lg text-sm leading-relaxed text-[#FAF8F5]/85 sm:text-base"
            >
              Discover handcrafted catering packages with embedded menus and
              fixed per-person rates. Zero negotiation — pay in full only after
              your event is completed.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.34, ease: HERO_EASE }}
              className="mt-8 flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row"
            >
              <Link
                href="/packages"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "h-11 w-full rounded-full bg-card px-7 text-sm font-semibold text-primary shadow-md transition-transform duration-200 hover:-translate-y-0.5 hover:bg-background sm:w-auto"
                )}
              >
                <span>Explore Packages</span>
                <ArrowRight className="size-4 transition-transform duration-200 group-hover/button:translate-x-0.5" />
              </Link>

              {/* নিচের "How CaterPro Works" সেকশন যোগ হলে সরাসরি সেখানে স্ক্রোল করবে */}
              <a
                href="#how-it-works"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "h-11 w-full rounded-full border-[#FAF8F5]/35 bg-white/10 px-7 text-sm font-medium text-white backdrop-blur-xs transition-transform duration-200 hover:-translate-y-0.5 hover:bg-white/20 hover:text-white sm:w-auto"
                )}
              >
                See How It Works
              </a>
            </motion.div>

            {/* সংক্ষিপ্ত ট্রাস্ট পয়েন্ট (রঙিন ডটসহ পরিষ্কার একটি লাইন) */}
            <motion.ul
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.44, ease: HERO_EASE }}
              className="mt-9 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-[#FAF8F5]/15 pt-5 text-xs font-medium text-amber-100/90 lg:justify-start"
            >
              {TRUST_POINTS.map((point) => (
                <li key={point} className="inline-flex items-center gap-2">
                  <span
                    className="size-1.5 rounded-full bg-amber-300"
                    aria-hidden="true"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </motion.ul>
          </div>

          {/* ডান কলাম: ২×২ ইন্টারঅ্যাক্টিভ ক্যাটারিং ফটো কোলাজ */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.75, delay: 0.2, ease: HERO_EASE }}
            onMouseLeave={() => setHoveredId(null)}
            className="mx-auto grid w-full max-w-md grid-cols-2 gap-3.5 sm:max-w-lg sm:gap-4 lg:col-span-6 lg:max-w-xl"
          >
            {COLLAGE_PHOTOS.map((photo) => {
              const isHovered = hoveredId === photo.id
              const isAnyHovered = hoveredId !== null
              const isDimmed = isAnyHovered && !isHovered

              return (
                <motion.div
                  key={photo.id}
                  animate={{
                    y: isHovered ? -4 : [0, -photo.floatDistance, 0],
                  }}
                  transition={
                    isHovered
                      ? { duration: 0.3, ease: HERO_EASE }
                      : {
                          duration: photo.floatDuration,
                          delay: photo.floatDelay,
                          repeat: Infinity,
                          ease: "easeInOut",
                        }
                  }
                  className={cn(
                    "relative",
                    photo.offsetClass,
                    isHovered ? "z-20" : "z-10"
                  )}
                >
                  <motion.div
                    animate={{
                      scale: isHovered ? 1.07 : isDimmed ? 0.92 : 1,
                      opacity: isDimmed ? 0.72 : 1,
                    }}
                    transition={{
                      type: "spring",
                      stiffness: 300,
                      damping: 26,
                    }}
                  >
                    <Link
                      href="/packages"
                      aria-label={`${photo.label} — browse catering packages`}
                      onMouseEnter={() => setHoveredId(photo.id)}
                      onFocus={() => setHoveredId(photo.id)}
                      onBlur={() => setHoveredId(null)}
                      className={cn(
                        "group relative block aspect-4/3 w-full overflow-hidden rounded-2xl border bg-[#3d0818] transition-all duration-300 outline-none focus-visible:ring-2 focus-visible:ring-amber-200",
                        isHovered
                          ? "border-amber-200/85 shadow-[0_24px_48px_-14px_rgba(0,0,0,0.55)]"
                          : "border-[#FAF8F5]/20 shadow-[0_14px_30px_-14px_rgba(0,0,0,0.45)]"
                      )}
                    >
                      <Image
                        src={photo.src}
                        alt={photo.alt}
                        fill
                        priority
                        sizes="(max-width: 640px) 46vw, (max-width: 1024px) 240px, 280px"
                        className={cn(
                          "object-cover transition-all duration-500 ease-out",
                          isHovered
                            ? "scale-105 brightness-105 grayscale-0 saturate-115"
                            : isDimmed
                              ? "brightness-75 grayscale-60 saturate-50"
                              : "brightness-95 saturate-95"
                        )}
                      />

                      {/* অন্য ছবির ওপর হোভার করলে এই ছবিতে হালকা মেরুন কালার ব্লেন্ড পড়বে */}
                      <span
                        aria-hidden="true"
                        className={cn(
                          "pointer-events-none absolute inset-0 bg-[#6b0f2b]/55 mix-blend-multiply transition-opacity duration-300",
                          isDimmed ? "opacity-100" : "opacity-0"
                        )}
                      />

                      {/* হোভার করা ছবির নিচে পরিষ্কার টাইটেল ব্যাজ ভেসে উঠবে */}
                      <span
                        className={cn(
                          "pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 via-black/30 to-transparent px-3.5 pt-8 pb-3 transition-opacity duration-300",
                          isHovered ? "opacity-100" : "opacity-0"
                        )}
                      >
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium tracking-wide text-[#FAF8F5]">
                          <span className="size-1.5 rounded-full bg-amber-300" />
                          {photo.label}
                        </span>
                      </span>
                    </Link>
                  </motion.div>
                </motion.div>
              )
            })}
          </motion.div>
        </div>
      </section>
    </MotionConfig>
  )
}
