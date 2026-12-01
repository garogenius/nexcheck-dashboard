'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'
import {
  AlertCircle,
  Building2,
  Check,
  Copy,
  KeyRound,
  Landmark,
  Loader2,
  LogOut,
  ShieldCheck,
  User,
} from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { ApiClientError, authApi } from '@/lib/api'
import { assetUrl } from '@/lib/assets'
import type {
  AccountType,
  AuthSessionData,
  TwoFactorChallengeData,
  TwoFactorSetupData,
} from '@/lib/types'

const ACCOUNT_OPTIONS: Array<{
  value: AccountType
  title: string
  description: string
  icon: typeof User
}> = [
  {
    value: 'INDIVIDUAL',
    title: 'Individual Account',
    description: 'Personal KYC identity verification and reusable NexPass access.',
    icon: User,
  },
  {
    value: 'BUSINESS_CORPORATE',
    title: 'Business / Corporate Account',
    description: 'KYB onboarding for fintechs, startups, and companies with multi-profile support.',
    icon: Building2,
  },
  {
    value: 'BANKING_ENTERPRISE',
    title: 'Banking / Enterprise Account',
    description: 'Institutional access for banks, MFBs, and PSPs with mandatory authenticator 2FA.',
    icon: Landmark,
  },
]

export default function OnboardingAccountTypePage() {
  const router = useRouter()
  const { user, isLoading, completeSession, logout } = useAuth()

  const [accountType, setAccountType] = useState<AccountType>('BUSINESS_CORPORATE')
  const [organizationName, setOrganizationName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Mandatory Banking/Enterprise 2FA setup triggered right after selecting BANKING_ENTERPRISE
  const [twoFactorChallenge, setTwoFactorChallenge] = useState<TwoFactorChallengeData | null>(null)
  const [twoFactorSetup, setTwoFactorSetup] = useState<TwoFactorSetupData | null>(null)
  const [totpCode, setTotpCode] = useState('')
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null)
  const [pendingSession, setPendingSession] = useState<AuthSessionData | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (isLoading) return
    if (!user) {
      router.replace('/login')
      return
    }
    if (user.isInternalAdmin) {
      router.replace('/admin')
      return
    }
    if (user.accountType && !twoFactorChallenge && !backupCodes) {
      router.replace(user.onboardingRoute)
    }
  }, [isLoading, user, twoFactorChallenge, backupCodes, router])

  const needsOrganization =
    accountType === 'BUSINESS_CORPORATE' || accountType === 'BANKING_ENTERPRISE'

  async function handleSelectAccountType(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting) return

    if (needsOrganization && organizationName.trim().length < 2) {
      setError(
        accountType === 'BANKING_ENTERPRISE'
          ? 'Please enter your institution name.'
          : 'Please enter your business name.'
      )
      return
    }

    setError(null)
    setIsSubmitting(true)
    try {
      const result = await authApi.selectAccountType({
        accountType,
        ...(needsOrganization ? { organizationName: organizationName.trim() } : {}),
      })

      if (result.requiresTwoFactor) {
        setTwoFactorChallenge(result)
        const setup = await authApi.setupTwoFactor(result.twoFactorToken)
        setTwoFactorSetup(setup)
        return
      }

      completeSession(result)
      router.replace(result.onboardingRoute)
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to save your account type. Please try again.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleVerify2fa(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting || !twoFactorChallenge) return

    setError(null)
    setIsSubmitting(true)
    try {
      const res = await authApi.verifyTwoFactor({
        code: totpCode.trim(),
        twoFactorToken: twoFactorChallenge.twoFactorToken,
      })
      if ('accessToken' in res && res.accessToken) {
        if (res.backupCodes && res.backupCodes.length > 0) {
          setBackupCodes(res.backupCodes)
          setPendingSession(res)
          return
        }
        completeSession(res)
        router.replace(res.onboardingRoute)
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Invalid authenticator code.')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard unavailable
    }
  }

  if (isLoading || !user) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#F8FAFC]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#031E49]">
          <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
          Loading onboarding...
        </div>
      </div>
    )
  }

  return (
    <main className="flex min-h-[100dvh] w-full flex-col bg-[#F8FAFC]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-2.5 sm:px-6">
          <img
            src={assetUrl('/brand/nexcheck-logo-light.png')}
            alt="NexCheck"
            className="h-6 w-auto object-contain"
          />
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-slate-600 sm:inline">{user.email}</span>
            <button
              type="button"
              onClick={() => void logout().then(() => router.replace('/login'))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#031E49] hover:bg-[#F8FAFC]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <section className="flex flex-1 flex-col items-center justify-center px-4 py-6">
        <div className="w-full max-w-[460px] rounded-xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
          {backupCodes && pendingSession ? (
            <div className="space-y-3.5">
              <div>
                <h1 className="text-lg font-bold text-[#031E49]">Save Your Recovery Codes</h1>
                <p className="mt-0.5 text-xs text-slate-600">
                  Store these single-use recovery codes securely. They will not be shown again.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] p-2.5 font-mono text-xs font-semibold text-[#031E49]">
                {backupCodes.map((code) => (
                  <div key={code} className="rounded bg-white px-2 py-1 text-center">
                    {code}
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => void copyText(backupCodes.join('\n'))}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#031E49]"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copied ? 'Copied' : 'Copy Codes'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    completeSession(pendingSession)
                    router.replace(pendingSession.onboardingRoute)
                  }}
                  className="flex-1 rounded-lg bg-[#00B16A] px-3 py-2 text-xs font-bold text-white"
                >
                  Continue to Onboarding
                </button>
              </div>
            </div>
          ) : twoFactorChallenge && twoFactorSetup ? (
            <div className="space-y-3.5">
              <div>
                <h1 className="text-lg font-bold text-[#031E49]">
                  Set Up Mandatory Enterprise 2FA
                </h1>
                <p className="mt-0.5 text-xs text-slate-600">
                  Scan this QR code in your authenticator app and enter the 6-digit code to finish
                  configuring your Banking / Enterprise account.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-[#F8FAFC] p-2.5">
                <img
                  src={twoFactorSetup.qrCodeDataUrl}
                  alt="Authenticator QR Code"
                  className="h-24 w-24 shrink-0 rounded border border-slate-200 bg-white p-1"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-[11px] font-medium text-slate-500">Manual Setup Key</p>
                  <p className="break-all rounded border border-slate-200 bg-white px-2 py-1 font-mono text-[11px] font-semibold text-[#031E49]">
                    {twoFactorSetup.secret}
                  </p>
                  <button
                    type="button"
                    onClick={() => void copyText(twoFactorSetup.secret)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B5ED7]"
                  >
                    <Copy className="h-3 w-3" />
                    {copied ? 'Copied' : 'Copy Key'}
                  </button>
                </div>
              </div>

              <form onSubmit={handleVerify2fa} className="space-y-3">
                <div>
                  <label htmlFor="onb-totp" className="mb-1 block text-xs font-semibold text-[#061224]">
                    6-Digit Authenticator Code <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      id="onb-totp"
                      type="text"
                      inputMode="numeric"
                      placeholder="123456"
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value)}
                      className="nex-input py-2 pl-8.5 pr-3 font-mono tracking-widest"
                      required
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#031E49] px-3.5 py-2.5 text-xs font-bold text-white"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-3.5 w-3.5 text-[#00B16A]" />
                      Activate 2FA & Continue
                    </>
                  )}
                </button>
              </form>
            </div>
          ) : (
            <form onSubmit={handleSelectAccountType} noValidate className="space-y-3.5">
              <div>
                <h1 className="text-lg font-bold tracking-tight text-[#031E49]">
                  KYC / KYB Onboarding — Select Account Type
                </h1>
                <p className="mt-0.5 text-xs text-slate-500">
                  Choose your account type to assign your role and open the right verification flow.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-2" role="radiogroup" aria-label="Account Type">
                {ACCOUNT_OPTIONS.map(({ value, title, description, icon: Icon }) => {
                  const selected = accountType === value
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => {
                        setAccountType(value)
                        setError(null)
                      }}
                      className={`flex w-full items-center gap-3 rounded-lg border p-2.5 text-left transition ${
                        selected
                          ? 'border-[#031E49] bg-[#031E49]/[0.03] ring-1 ring-[#031E49]'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          selected ? 'bg-[#031E49] text-[#00B16A]' : 'bg-[#F8FAFC] text-slate-500'
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-[#031E49]">{title}</div>
                        <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                          {description}
                        </p>
                      </div>
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? 'border-[#00B16A] bg-[#00B16A] text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {selected && <Check className="h-2.5 w-2.5" />}
                      </span>
                    </button>
                  )
                })}
              </div>

              {needsOrganization && (
                <div>
                  <label
                    htmlFor="onb-org"
                    className="mb-1 block text-xs font-semibold text-[#061224]"
                  >
                    {accountType === 'BANKING_ENTERPRISE' ? 'Institution Name' : 'Business Name'}{' '}
                    <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Building2 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      id="onb-org"
                      type="text"
                      placeholder={
                        accountType === 'BANKING_ENTERPRISE'
                          ? 'Meridian Commercial Bank Plc'
                          : 'PayBridge Fintech Ltd'
                      }
                      value={organizationName}
                      onChange={(e) => setOrganizationName(e.target.value)}
                      className="nex-input py-2 pl-8.5 pr-3"
                      required
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#031E49] px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-[#061224] disabled:opacity-65"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Saving Account Type...
                  </>
                ) : (
                  'Continue Onboarding'
                )}
              </button>
            </form>
          )}
        </div>
      </section>
    </main>
  )
}
