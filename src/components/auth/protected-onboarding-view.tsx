'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  KeyRound,
  Landmark,
  Loader2,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  User,
} from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { ApiClientError, authApi } from '@/lib/api'
import type { AccountType, TwoFactorSetupData } from '@/lib/types'

interface ProtectedOnboardingViewProps {
  expectedAccountType: AccountType
  title: string
  subtitle: string
  nextSteps: string[]
}

export function ProtectedOnboardingView({
  expectedAccountType,
  title,
  subtitle,
  nextSteps,
}: ProtectedOnboardingViewProps) {
  const router = useRouter()
  const { user, permissions, isLoading, logout, updateUser } = useAuth()

  const [verifiedAccess, setVerifiedAccess] = useState(false)
  const [accessError, setAccessError] = useState<string | null>(null)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  // Optional 2FA management for Individual & Business accounts
  const [setupData, setSetupData] = useState<TwoFactorSetupData | null>(null)
  const [code, setCode] = useState('')
  const [disablePassword, setDisablePassword] = useState('')
  const [twoFaMessage, setTwoFaMessage] = useState<string | null>(null)
  const [twoFaError, setTwoFaError] = useState<string | null>(null)
  const [twoFaBusy, setTwoFaBusy] = useState(false)

  useEffect(() => {
    if (isLoading) return
    if (!user) {
      router.replace('/login')
      return
    }
    if (user.accountType !== expectedAccountType) {
      router.replace(user.onboardingRoute)
      return
    }

    const segment =
      expectedAccountType === 'INDIVIDUAL'
        ? 'individual'
        : expectedAccountType === 'BUSINESS_CORPORATE'
          ? 'business'
          : 'enterprise'

    authApi
      .checkOnboardingAccess(segment)
      .then(() => {
        setVerifiedAccess(true)
        setAccessError(null)
      })
      .catch((err) => {
        if (err instanceof ApiClientError && err.status === 401) {
          router.replace('/login')
          return
        }
        setAccessError(
          err instanceof ApiClientError
            ? err.message
            : 'Unable to verify onboarding access.'
        )
      })
  }, [isLoading, user, expectedAccountType, router])

  async function handleLogout(allDevices = false) {
    setIsLoggingOut(true)
    try {
      await logout(allDevices)
      router.replace('/login')
    } finally {
      setIsLoggingOut(false)
    }
  }

  async function handleStart2faSetup() {
    setTwoFaError(null)
    setTwoFaMessage(null)
    setTwoFaBusy(true)
    try {
      const data = await authApi.setupTwoFactor()
      setSetupData(data)
    } catch (err) {
      setTwoFaError(err instanceof ApiClientError ? err.message : 'Unable to start 2FA setup.')
    } finally {
      setTwoFaBusy(false)
    }
  }

  async function handleConfirm2faSetup(e: FormEvent) {
    e.preventDefault()
    setTwoFaError(null)
    setTwoFaBusy(true)
    try {
      const res = await authApi.verifyTwoFactor({ code: code.trim() })
      if (res.user) updateUser(res.user)
      setSetupData(null)
      setCode('')
      setTwoFaMessage('Two-factor authentication is now enabled on your account.')
    } catch (err) {
      setTwoFaError(err instanceof ApiClientError ? err.message : 'Invalid authenticator code.')
    } finally {
      setTwoFaBusy(false)
    }
  }

  async function handleDisable2fa(e: FormEvent) {
    e.preventDefault()
    setTwoFaError(null)
    setTwoFaMessage(null)
    setTwoFaBusy(true)
    try {
      const res = await authApi.disableTwoFactor({
        password: disablePassword,
        code: code.trim(),
      })
      updateUser(res.user)
      setDisablePassword('')
      setCode('')
      setTwoFaMessage('Two-factor authentication has been disabled.')
    } catch (err) {
      setTwoFaError(err instanceof ApiClientError ? err.message : 'Unable to disable 2FA.')
    } finally {
      setTwoFaBusy(false)
    }
  }

  if (isLoading || !user || user.accountType !== expectedAccountType) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#F8FAFC]">
        <div className="flex items-center gap-2.5 text-sm font-semibold text-[#031E49]">
          <Loader2 className="h-5 w-5 animate-spin text-[#00B16A]" />
          Verifying secure session...
        </div>
      </div>
    )
  }

  const AccountIcon =
    expectedAccountType === 'INDIVIDUAL'
      ? User
      : expectedAccountType === 'BUSINESS_CORPORATE'
        ? Building2
        : Landmark

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] text-[#061224]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3.5">
          <img
            src="/brand/nexcheck-logo-light.png"
            alt="NexCheck"
            className="h-7 w-auto object-contain"
          />

          <div className="flex items-center gap-3">
            <span className="hidden rounded-full bg-[#031E49]/8 px-3 py-1 text-xs font-semibold text-[#031E49] sm:inline-flex">
              {user.email}
            </span>
            <button
              type="button"
              disabled={isLoggingOut}
              onClick={() => void handleLogout(false)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#031E49] transition hover:bg-[#F8FAFC] disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5" />
              {isLoggingOut ? 'Signing out...' : 'Sign Out'}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-8">
        {accessError && (
          <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{accessError}</span>
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#031E49] text-[#00B16A]">
                <AccountIcon className="h-6 w-6" />
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#00B16A]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#00B16A]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {verifiedAccess ? 'Authenticated & Role Verified' : 'Session Active'}
                </div>
                <h1 className="mt-1 text-2xl font-extrabold text-[#031E49]">{title}</h1>
                <p className="text-sm text-slate-600">{subtitle}</p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-2.5 text-xs">
              <div className="font-semibold text-slate-500">Assigned Role</div>
              <div className="mt-0.5 font-mono font-bold text-[#031E49]">{user.role}</div>
            </div>
          </div>

          <div className="mt-5 grid gap-5 md:grid-cols-2">
            {/* Account Summary */}
            <div className="space-y-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
              <h2 className="text-sm font-bold text-[#031E49]">Account Security Profile</h2>
              <dl className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Full Name</dt>
                  <dd className="font-semibold text-[#061224]">{user.fullName}</dd>
                </div>
                {user.organizationName && (
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Organization</dt>
                    <dd className="font-semibold text-[#061224]">{user.organizationName}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-slate-500">Account Tier</dt>
                  <dd className="font-semibold text-[#031E49]">{user.accountType}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Email Verified</dt>
                  <dd className="font-semibold text-[#00B16A]">Verified</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Two-Factor Auth</dt>
                  <dd
                    className={`font-semibold ${
                      user.twoFactorEnabled ? 'text-[#00B16A]' : 'text-slate-600'
                    }`}
                  >
                    {user.twoFactorEnabled
                      ? user.twoFactorRequired
                        ? 'Enforced & Active'
                        : 'Enabled'
                      : 'Not Enabled'}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Active Scopes</dt>
                  <dd className="font-semibold text-[#031E49]">{permissions.length} granted</dd>
                </div>
              </dl>
            </div>

            {/* Two-Factor Controls & Upcoming Onboarding Steps */}
            <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
              <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#031E49]">
                <ShieldCheck className="h-4 w-4 text-[#00B16A]" />
                Two-Factor Authentication (TOTP)
              </h2>

              {twoFaMessage && (
                <p className="rounded-lg bg-[#00B16A]/10 px-3 py-2 text-xs font-medium text-[#031E49]">
                  {twoFaMessage}
                </p>
              )}
              {twoFaError && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{twoFaError}</p>
              )}

              {user.twoFactorRequired ? (
                <div className="flex items-start gap-2 rounded-lg bg-[#F8FAFC] p-3 text-xs text-slate-600">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5ED7]" />
                  <span>
                    Authenticator-based 2FA is <strong>mandatory</strong> for Banking / Enterprise
                    accounts and cannot be disabled.
                  </span>
                </div>
              ) : !user.twoFactorEnabled ? (
                setupData ? (
                  <form onSubmit={handleConfirm2faSetup} className="space-y-2.5">
                    <div className="flex items-center gap-3">
                      <img
                        src={setupData.qrCodeDataUrl}
                        alt="TOTP QR"
                        className="h-24 w-24 rounded-lg border border-slate-200"
                      />
                      <div className="min-w-0 flex-1 text-xs">
                        <p className="font-semibold text-[#031E49]">Scan & enter 6-digit code</p>
                        <p className="mt-1 break-all font-mono text-[10px] text-slate-600">
                          {setupData.secret}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="123456"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        className="nex-input px-3 py-2 font-mono text-xs"
                        required
                      />
                      <button
                        type="submit"
                        disabled={twoFaBusy}
                        className="rounded-lg bg-[#00B16A] px-3 py-2 text-xs font-bold text-white"
                      >
                        Verify
                      </button>
                    </div>
                  </form>
                ) : (
                  <button
                    type="button"
                    disabled={twoFaBusy}
                    onClick={() => void handleStart2faSetup()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#031E49] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#061224]"
                  >
                    <KeyRound className="h-3.5 w-3.5 text-[#00B16A]" />
                    Enable Authenticator 2FA
                  </button>
                )
              ) : (
                <form onSubmit={handleDisable2fa} className="space-y-2">
                  <p className="text-xs text-slate-600">
                    To disable optional 2FA, confirm your password and current authenticator code.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="password"
                      placeholder="Current password"
                      value={disablePassword}
                      onChange={(e) => setDisablePassword(e.target.value)}
                      className="nex-input px-2.5 py-1.5 text-xs"
                      required
                    />
                    <input
                      type="text"
                      placeholder="6-digit code"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      className="nex-input px-2.5 py-1.5 font-mono text-xs"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={twoFaBusy}
                    className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    Disable 2FA
                  </button>
                </form>
              )}

              <div className="border-t border-slate-100 pt-3">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Upcoming Onboarding Phase (Feature 02+)
                </h3>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                  {nextSteps.map((step) => (
                    <li key={step} className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#00B16A]" />
                      {step}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
