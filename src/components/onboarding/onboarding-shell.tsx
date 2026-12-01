'use client'

import { useRouter } from 'next/navigation'
import type { ReactNode } from 'react'
import { Check, LogOut } from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { assetUrl } from '@/lib/assets'

export interface OnboardingStepDef {
  number: number
  label: string
}

interface OnboardingShellProps {
  title: string
  subtitle: string
  steps: OnboardingStepDef[]
  currentStep: number
  completedSteps: number[]
  savedNotice?: string | null
  children: ReactNode
}

export function OnboardingShell({
  title,
  subtitle,
  steps,
  currentStep,
  completedSteps,
  savedNotice,
  children,
}: OnboardingShellProps) {
  const router = useRouter()
  const { user, logout } = useAuth()

  const progressPct = Math.round(((currentStep - 1) / Math.max(steps.length - 1, 1)) * 100)

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#F8FAFC]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <img
            src={assetUrl('/brand/nexcheck-logo-light.png')}
            alt="NexCheck"
            className="h-6 w-auto object-contain"
          />
          <div className="flex items-center gap-3">
            {user && <span className="hidden text-xs text-slate-600 sm:inline">{user.email}</span>}
            <button
              type="button"
              onClick={() => void logout().then(() => router.replace('/login'))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#031E49] transition hover:bg-[#F8FAFC]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6">
        <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#031E49]">{title}</h1>
            <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
          </div>
          <div className="text-xs font-semibold text-[#031E49]">
            Step {currentStep} of {steps.length} ({progressPct}%)
          </div>
        </div>

        {/* Step Progress Indicator */}
        <div className="mb-5 rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="mb-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[#00B16A] transition-all duration-300"
              style={{ width: `${Math.max(8, progressPct)}%` }}
            />
          </div>
          <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7">
            {steps.map((step) => {
              const isCurrent = step.number === currentStep
              const isDone = completedSteps.includes(step.number) || step.number < currentStep
              return (
                <li key={step.number} className="flex items-center gap-2 text-xs">
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                      isCurrent
                        ? 'bg-[#031E49] text-white'
                        : isDone
                          ? 'bg-[#00B16A] text-white'
                          : 'border border-slate-300 bg-white text-slate-500'
                    }`}
                  >
                    {isDone && !isCurrent ? <Check className="h-3 w-3" /> : step.number}
                  </span>
                  <span
                    className={`truncate text-[11px] ${
                      isCurrent
                        ? 'font-bold text-[#031E49]'
                        : isDone
                          ? 'font-medium text-slate-700'
                          : 'text-slate-400'
                    }`}
                  >
                    {step.label}
                  </span>
                </li>
              )
            })}
          </ol>
        </div>

        {savedNotice && (
          <div className="mb-4 rounded-lg border border-[#00B16A]/30 bg-[#00B16A]/10 px-3 py-2 text-xs font-medium text-[#031E49]">
            {savedNotice}
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
          {children}
        </div>
      </main>
    </div>
  )
}
