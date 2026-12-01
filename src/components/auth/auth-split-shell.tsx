'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArrowRight, ShieldCheck } from 'lucide-react'
import { assetUrl } from '@/lib/assets'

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
  return (
    <main className="flex min-h-[100dvh] w-full flex-col bg-white lg:h-[100dvh] lg:flex-row lg:overflow-hidden">
      {/* Left Static Visual Panel — user-supplied image, no slider, short single title & description */}
      <section
        aria-label="NexCheck identity verification"
        className="relative hidden w-full flex-col justify-between overflow-hidden bg-[#031E49] px-8 py-7 text-white lg:flex lg:w-[54%] xl:w-[56%] xl:px-10"
      >
        <img
          src={assetUrl('/images/login-hero.jpg')}
          alt="NexCheck identity verification experience"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
        />

        <div className="nex-hero-overlay pointer-events-none absolute inset-0" aria-hidden="true" />

        {/* Top Official Dark-Mode NexCheck Logo */}
        <div className="relative z-10">
          <img
            src={assetUrl('/brand/nexcheck-logo-dark.png')}
            alt="NexCheck"
            className="h-7 w-auto object-contain"
          />
        </div>

        {/* Bottom Short Single Title + Short Description */}
        <div className="relative z-10 max-w-md space-y-1.5">
          <h1 className="text-2xl font-bold leading-snug tracking-tight text-white xl:text-[1.7rem]">
            Secure Identity. <span className="text-[#00B16A]">Trusted Transactions.</span>
          </h1>
          <p className="text-xs leading-relaxed text-slate-200">
            Fast KYC verification, bank intelligence, and real-time fraud protection in one secure
            platform.
          </p>
        </div>
      </section>

      {/* Right Authentication Panel — compact, refined, single-screen on desktop & mobile */}
      <section className="flex min-h-[100dvh] w-full flex-col justify-between bg-white px-5 py-4 sm:px-7 sm:py-5 lg:h-[100dvh] lg:min-h-0 lg:w-[46%] lg:overflow-hidden lg:px-9 xl:w-[44%] xl:px-10">
        <header className="flex shrink-0 items-center justify-between gap-3">
          <Link href="/login" className="flex items-center lg:invisible" aria-label="NexCheck Home">
            <img
              src={assetUrl('/brand/nexcheck-logo-light.png')}
              alt="NexCheck"
              className="h-6 w-auto object-contain"
            />
          </Link>

          <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs">
            <span className="hidden text-slate-500 sm:inline">{topRightPrompt}</span>
            <Link
              href={topRightHref}
              className="inline-flex items-center gap-1 whitespace-nowrap font-semibold text-[#0B5ED7] transition hover:text-[#031E49]"
            >
              {topRightLinkLabel}
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </header>

        <div className="mx-auto my-auto w-full max-w-[360px] py-3">{children}</div>

        <footer className="mx-auto w-full max-w-[360px] shrink-0">
          <div className="flex items-center gap-2.5 rounded-lg border border-slate-200/80 bg-[#F8FAFC] px-3 py-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#0B5ED7]" aria-hidden="true" />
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
