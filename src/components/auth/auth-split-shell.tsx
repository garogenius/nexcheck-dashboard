'use client'

import Link from 'next/link'
import { useState, type ReactNode } from 'react'
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Landmark,
  Lock,
  ShieldCheck,
  UserCheck,
  Zap,
} from 'lucide-react'

const SHOWCASE_SLIDES = [
  {
    accentLine: 'A Safer Digital Nigeria.',
    description:
      'Powering trust in every transaction with advanced identity verification, fraud detection and transaction security.',
    features: [
      { icon: ShieldCheck, label: 'KYC & Identity Verification' },
      { icon: Landmark, label: 'Bank Directory & Name Enquiry' },
      { icon: Lock, label: 'Fraud Detection & Risk Scoring' },
      { icon: Zap, label: 'Idempotency-as-a-Service' },
    ],
  },
  {
    accentLine: 'Built for Every Tier.',
    description:
      'Dedicated onboarding and role-based security controls tailored for Individuals, Businesses, and Tier-1 Banking Institutions.',
    features: [
      { icon: UserCheck, label: 'Individual Verified Identity' },
      { icon: Landmark, label: 'Multi-Profile Business Accounts' },
      { icon: ShieldCheck, label: 'Mandatory Enterprise TOTP 2FA' },
      { icon: Lock, label: 'Cryptographic Session Protection' },
    ],
  },
  {
    accentLine: 'Zero Replay. Real-Time Defense.',
    description:
      'Deterministic idempotency locking, salted consortium threat alerts, and sub-80ms risk evaluation behind one unified portal.',
    features: [
      { icon: Zap, label: 'Deterministic Idempotency Guard' },
      { icon: ShieldCheck, label: 'Cross-Institution Threat Alerts' },
      { icon: Lock, label: 'Scoped Keys & HMAC-SHA256' },
      { icon: Landmark, label: 'Live Inter-Bank Health Telemetry' },
    ],
  },
] as const

interface AuthSplitShellProps {
  topRightPrompt: string
  topRightLinkLabel: string
  topRightHref: string
  children: ReactNode
}

export function AuthSplitShell({
  topRightPrompt,
  topRightLinkLabel,
  topRightHref,
  children,
}: AuthSplitShellProps) {
  const [slideIndex, setSlideIndex] = useState(0)
  const slide = SHOWCASE_SLIDES[slideIndex]
  const marketingUrl =
    process.env.NEXT_PUBLIC_MARKETING_URL || 'https://garogenius.github.io/nexcheck-website/'

  const handlePrev = () =>
    setSlideIndex((prev) => (prev === 0 ? SHOWCASE_SLIDES.length - 1 : prev - 1))
  const handleNext = () =>
    setSlideIndex((prev) => (prev + 1) % SHOWCASE_SLIDES.length)

  return (
    <main className="flex min-h-[100dvh] w-full flex-col bg-white lg:h-[100dvh] lg:flex-row lg:overflow-hidden">
      {/* Left Brand Showcase Panel — matches supplied login screenshot in official NexCheck palette */}
      <section
        aria-label="NexCheck platform security overview"
        className="nex-brand-panel relative hidden w-full flex-col justify-between overflow-hidden px-10 py-8 text-white lg:flex lg:w-[55%] xl:w-[58%] xl:px-14 xl:py-9"
      >
        <div className="nex-grid-overlay pointer-events-none absolute inset-0" aria-hidden="true" />

        {/* Subtle brand accent lines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-1/2 h-[420px] w-[420px] -translate-y-1/2 rounded-full border border-[#0B5ED7]/25"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 top-1/2 h-[300px] w-[300px] -translate-y-1/2 rounded-full border border-[#00B16A]/20"
        />

        {/* Top Approved Dark-Mode Brand Wordmark */}
        <div className="relative z-10 flex items-center justify-between">
          <img
            src="/brand/nexcheck-logo-dark.png"
            alt="NexCheck"
            className="h-9 w-auto object-contain xl:h-10"
          />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#00B16A]/35 bg-[#00B16A]/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#00B16A]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#00B16A]" />
            ISO 27001 · NDPA ALIGNED
          </span>
        </div>

        {/* Center Content + Visual Emblem (mirroring screenshot split composition) */}
        <div className="relative z-10 my-auto grid grid-cols-12 items-center gap-6 py-4">
          <div className="col-span-7 flex flex-col gap-4">
            <h1 className="text-3xl font-extrabold leading-[1.12] tracking-tight text-white xl:text-[2.5rem]">
              Secure Identity.
              <br />
              Trusted Transactions.
              <br />
              <span className="text-[#00B16A]">{slide.accentLine}</span>
            </h1>

            <p className="max-w-md text-sm leading-relaxed text-slate-300 xl:text-[15px]">
              {slide.description}
            </p>

            <ul className="mt-1 space-y-2.5">
              {slide.features.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-3 text-sm font-medium text-slate-100">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#00B16A]/35 bg-[#061224]/70 text-[#00B16A]">
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span>{label}</span>
                </li>
              ))}
            </ul>

            <div className="pt-2">
              <a
                href={marketingUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-bold text-[#031E49] transition hover:bg-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#00B16A]"
              >
                Learn More
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Right-side Enterprise Trust Emblem (Phone + Shield + Verified ID + Bank Pillar) */}
          <div className="col-span-5 flex items-center justify-center" aria-hidden="true">
            <div className="relative flex h-[310px] w-full max-w-[270px] items-center justify-center">
              {/* Base platform ring */}
              <div className="absolute bottom-5 h-10 w-56 rounded-full border border-[#00B16A]/45 bg-[#061224]/80 shadow-[0_0_32px_rgba(0,177,106,0.22)]" />

              {/* Center Secure Device Card */}
              <div className="relative z-10 flex h-56 w-36 flex-col items-center justify-center rounded-3xl border border-[#0B5ED7]/50 bg-[#061224]/95 p-4 shadow-2xl">
                <div className="mb-3 h-1 w-10 rounded-full bg-slate-700" />
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-[#00B16A]/40 bg-[#031E49] p-3 shadow-inner">
                  <img
                    src="/brand/nexcheck-icon.png"
                    alt=""
                    className="h-14 w-14 object-contain"
                  />
                </div>
                <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#00B16A]/15 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#00B16A]">
                  VERIFIED
                </span>
                <div className="mt-2 h-1.5 w-20 rounded-full bg-slate-700/80" />
                <div className="mt-1.5 h-1.5 w-14 rounded-full bg-slate-800" />
              </div>

              {/* Left Verified ID Floating Card */}
              <div className="absolute bottom-8 -left-4 z-20 flex w-28 items-center gap-2 rounded-xl border border-white/20 bg-white/95 p-2 text-[#031E49] shadow-xl">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#031E49] text-[#00B16A]">
                  <UserCheck className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold leading-tight">KYC / KYB</div>
                  <div className="text-[9px] font-semibold text-[#00B16A]">99.9% Match</div>
                </div>
              </div>

              {/* Right Institutional Banking Badge */}
              <div className="absolute bottom-5 -right-4 z-20 flex w-28 items-center gap-2 rounded-xl border border-[#0B5ED7]/45 bg-[#031E49]/95 p-2 text-white shadow-xl">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0B5ED7] text-white">
                  <Landmark className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold leading-tight">Bank Guard</div>
                  <div className="text-[9px] font-medium text-slate-300">2FA Enforced</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Carousel Controls (matching screenshot footer controls) */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous highlight"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white transition hover:border-[#00B16A] hover:bg-white/10"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1.5">
              {SHOWCASE_SLIDES.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSlideIndex(idx)}
                  aria-label={`Highlight slide ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === slideIndex ? 'w-6 bg-[#00B16A]' : 'w-1.5 bg-white/30 hover:bg-white/50'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next highlight"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white transition hover:border-[#00B16A] hover:bg-white/10"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <p className="text-[11px] font-medium text-slate-400">
            Powered by Nohhby Technologies Limited
          </p>
        </div>
      </section>

      {/* Right Authentication Form Panel — strictly engineered to fit ONE display screen */}
      <section className="flex min-h-[100dvh] w-full flex-col justify-between bg-white px-5 py-4 sm:px-8 sm:py-5 lg:h-[100dvh] lg:min-h-0 lg:w-[45%] lg:overflow-hidden lg:px-10 lg:py-6 xl:w-[42%] xl:px-12">
        {/* Top Bar: Mobile Approved Brand Logo + Account Switch Link */}
        <header className="flex shrink-0 items-center justify-between gap-3">
          <Link href="/login" className="flex items-center lg:invisible" aria-label="NexCheck Home">
            <img
              src="/brand/nexcheck-logo-light.png"
              alt="NexCheck"
              className="h-7 w-auto object-contain"
            />
          </Link>

          <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs sm:text-[13px]">
            <span className="hidden text-slate-500 sm:inline">{topRightPrompt}</span>
            <Link
              href={topRightHref}
              className="inline-flex items-center gap-1 whitespace-nowrap font-semibold text-[#0B5ED7] transition hover:text-[#031E49]"
            >
              {topRightLinkLabel}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </header>

        {/* Main Centered Form Content */}
        <div className="mx-auto my-auto w-full max-w-[430px] py-2">{children}</div>

        {/* Bottom Enterprise Security Notice (matching screenshot footer card) */}
        <footer className="mx-auto w-full max-w-[430px] shrink-0">
          <div className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-[#F8FAFC] px-3.5 py-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#031E49]/8 text-[#031E49]">
              <ShieldCheck className="h-4 w-4 text-[#00B16A]" aria-hidden="true" />
            </span>
            <p className="text-[11px] leading-snug text-slate-600">
              Your security is our priority. All sessions are protected with enterprise-grade
              encryption and audit monitoring.
            </p>
          </div>
        </footer>
      </section>
    </main>
  )
}
