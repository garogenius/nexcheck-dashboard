'use client'

import Link from 'next/link'
import { useEffect, useState, type ReactNode } from 'react'
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Landmark,
  Lock,
  ShieldCheck,
  Zap,
} from 'lucide-react'
import { assetUrl } from '@/lib/assets'

const LOGIN_SLIDES = [
  {
    image: '/slides/slide-security.jpg',
    imageAlt: 'NexCheck identity verification shield and banking infrastructure',
    line1: 'Secure Identity.',
    line2: 'Trusted Transactions.',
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
    image: '/slides/slide-banking.jpg',
    imageAlt: 'NexCheck banking infrastructure and inter-bank protection',
    line1: 'Banking Grade.',
    line2: 'Built for Institutions.',
    accentLine: 'One Unified API.',
    description:
      'Real-time account name enquiry, standardized bank directories, and cryptographic session security across every channel.',
    features: [
      { icon: Landmark, label: 'Commercial & Microfinance Bank Directory' },
      { icon: ShieldCheck, label: 'Smart KYC Name Match Verification' },
      { icon: Lock, label: 'Mandatory Enterprise TOTP 2FA' },
      { icon: Zap, label: 'Sub-80ms Risk & Directory Responses' },
    ],
  },
  {
    image: '/slides/slide-fraud.jpg',
    imageAlt: 'NexCheck fraud defense and idempotency lock shield',
    line1: 'Zero Double-Spend.',
    line2: 'Real-Time Defense.',
    accentLine: 'Consortium Protected.',
    description:
      'Prevent duplicate payouts, replay attacks, and coordinated fraud with deterministic idempotency and shared threat intelligence.',
    features: [
      { icon: Zap, label: 'Deterministic Idempotency Guard' },
      { icon: Lock, label: 'Payload Tamper Detection' },
      { icon: ShieldCheck, label: 'Salted Consortium Threat Alerts' },
      { icon: Landmark, label: 'Real-Time Incident Command Alerts' },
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
  const slide = LOGIN_SLIDES[slideIndex]
  const marketingUrl =
    process.env.NEXT_PUBLIC_MARKETING_URL || 'https://garogenius.github.io/nexcheck-website/'

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % LOGIN_SLIDES.length)
    }, 6500)
    return () => clearInterval(timer)
  }, [])

  const handlePrev = () =>
    setSlideIndex((prev) => (prev === 0 ? LOGIN_SLIDES.length - 1 : prev - 1))
  const handleNext = () =>
    setSlideIndex((prev) => (prev + 1) % LOGIN_SLIDES.length)

  return (
    <main className="flex min-h-[100dvh] w-full flex-col bg-white lg:h-[100dvh] lg:flex-row lg:overflow-hidden">
      {/* Left Full-Bleed Image Slider Panel — matches reference design in official NexCheck palette */}
      <section
        aria-label="NexCheck security showcase"
        className="relative hidden w-full flex-col justify-between overflow-hidden bg-[#031E49] px-10 py-8 text-white lg:flex lg:w-[56%] xl:w-[58%] xl:px-12 xl:py-9"
      >
        {/* Full-bleed image slider layers */}
        {LOGIN_SLIDES.map((item, idx) => (
          <img
            key={item.image}
            src={assetUrl(item.image)}
            alt={item.imageAlt}
            aria-hidden={idx !== slideIndex}
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-right transition-opacity duration-500 ${
              idx === slideIndex ? 'opacity-100' : 'opacity-0'
            }`}
          />
        ))}

        {/* Readability scrim keeping left typography crisp while letting right 3D scene shine */}
        <div className="nex-slider-scrim pointer-events-none absolute inset-0" aria-hidden="true" />

        {/* Top Official Dark-Mode NexCheck Logo (zero tags/badges) */}
        <div className="relative z-10">
          <img
            src={assetUrl('/brand/nexcheck-logo-dark.png')}
            alt="NexCheck"
            className="h-9 w-auto object-contain xl:h-10"
          />
        </div>

        {/* Left-aligned Hero Copy + 4 Capabilities + Learn More CTA */}
        <div className="relative z-10 my-auto max-w-[390px] space-y-4">
          <h1 className="text-[2rem] font-extrabold leading-[1.12] tracking-tight text-white xl:text-[2.45rem]">
            {slide.line1}
            <br />
            {slide.line2}
            <br />
            <span className="text-[#00B16A]">{slide.accentLine}</span>
          </h1>

          <p className="text-sm leading-relaxed text-slate-200">{slide.description}</p>

          <ul className="space-y-2.5 pt-1">
            {slide.features.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-3 text-sm font-medium text-white">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#061224]/75 text-[#00B16A] ring-1 ring-[#00B16A]/40">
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
              className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-bold text-[#031E49] shadow-sm transition hover:bg-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#00B16A]"
            >
              Learn More
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Bottom Image Slider Controls (< ● · · >) */}
        <div className="relative z-10 flex items-center gap-3">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous slide"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-[#061224]/45 text-white transition hover:border-[#00B16A] hover:bg-[#061224]/75"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-1.5">
            {LOGIN_SLIDES.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSlideIndex(idx)}
                aria-label={`Slide ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  idx === slideIndex ? 'w-6 bg-[#00B16A]' : 'w-1.5 bg-white/40 hover:bg-white/70'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next slide"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-[#061224]/45 text-white transition hover:border-[#00B16A] hover:bg-[#061224]/75"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Right Authentication Panel — crisp white, single-screen desktop & mobile */}
      <section className="flex min-h-[100dvh] w-full flex-col justify-between bg-white px-5 py-5 sm:px-8 sm:py-6 lg:h-[100dvh] lg:min-h-0 lg:w-[44%] lg:overflow-hidden lg:px-10 xl:w-[42%] xl:px-12">
        <header className="flex shrink-0 items-center justify-between gap-3">
          <Link href="/login" className="flex items-center lg:invisible" aria-label="NexCheck Home">
            <img
              src={assetUrl('/brand/nexcheck-logo-light.png')}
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

        <div className="mx-auto my-auto w-full max-w-[400px] py-4">{children}</div>

        <footer className="mx-auto w-full max-w-[400px] shrink-0">
          <div className="flex items-center gap-3 rounded-xl border border-slate-200/90 bg-[#F8FAFC] px-4 py-3">
            <ShieldCheck className="h-5 w-5 shrink-0 text-[#0B5ED7]" aria-hidden="true" />
            <p className="text-[11px] leading-snug text-slate-600">
              Your security is our priority. All transactions are protected with enterprise-grade
              encryption.
            </p>
          </div>
        </footer>
      </section>
    </main>
  )
}
