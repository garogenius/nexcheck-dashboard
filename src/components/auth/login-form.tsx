'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
} from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { ApiClientError, authApi } from '@/lib/api'
import { validateLoginForm } from '@/lib/validation'
import type { AuthSessionData, TwoFactorChallengeData, TwoFactorSetupData } from '@/lib/types'

export function LoginForm() {
  const router = useRouter()
  const { user, isLoading: authLoading, login, completeSession } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [errorCode, setErrorCode] = useState<string | null>(null)
  const [infoMessage, setInfoMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isResending, setIsResending] = useState(false)

  // 2FA challenge / mandatory setup state
  const [twoFactorChallenge, setTwoFactorChallenge] = useState<TwoFactorChallengeData | null>(null)
  const [twoFactorSetup, setTwoFactorSetup] = useState<TwoFactorSetupData | null>(null)
  const [totpCode, setTotpCode] = useState('')
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null)
  const [pendingSession, setPendingSession] = useState<AuthSessionData | null>(null)
  const [copiedSecret, setCopiedSecret] = useState(false)

  useEffect(() => {
    if (!authLoading && user && !backupCodes) {
      router.replace(user.onboardingRoute || '/onboarding/individual')
    }
  }, [authLoading, user, backupCodes, router])

  async function handleLoginSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting) return

    setFormError(null)
    setErrorCode(null)
    setInfoMessage(null)

    const errors = validateLoginForm({ email, password })
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setIsSubmitting(true)
    try {
      const result = await login({
        email: email.trim().toLowerCase(),
        password,
        rememberMe,
      })

      if (result.requiresTwoFactor) {
        setTwoFactorChallenge(result)
        if (result.twoFactorSetupRequired) {
          const setup = await authApi.setupTwoFactor(result.twoFactorToken)
          setTwoFactorSetup(setup)
        }
        return
      }

      router.replace(result.onboardingRoute || '/onboarding/individual')
    } catch (err) {
      if (err instanceof ApiClientError) {
        setFormError(err.message)
        setErrorCode(err.code)
        if (err.fields) setFieldErrors(err.fields)
      } else {
        setFormError('Unable to reach NexCheck authentication servers. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleResendVerification() {
    if (isResending || !email.trim()) return
    setIsResending(true)
    setInfoMessage(null)
    try {
      const res = await authApi.resendVerification(email.trim().toLowerCase())
      setInfoMessage(res.message)
      setFormError(null)
      setErrorCode(null)
    } catch (err) {
      setFormError(
        err instanceof ApiClientError ? err.message : 'Unable to resend verification email.'
      )
    } finally {
      setIsResending(false)
    }
  }

  async function handleVerifyTwoFactor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting || !twoFactorChallenge) return

    const cleaned = totpCode.trim()
    if (cleaned.length < 6) {
      setFormError('Enter a valid 6-digit authenticator code or backup code.')
      return
    }

    setFormError(null)
    setIsSubmitting(true)
    try {
      const res = await authApi.verifyTwoFactor({
        code: cleaned,
        twoFactorToken: twoFactorChallenge.twoFactorToken,
      })

      if ('accessToken' in res && res.accessToken) {
        if (res.backupCodes && res.backupCodes.length > 0) {
          setBackupCodes(res.backupCodes)
          setPendingSession(res)
          return
        }
        completeSession(res)
        router.replace(res.onboardingRoute || '/onboarding/enterprise')
      }
    } catch (err) {
      setFormError(
        err instanceof ApiClientError ? err.message : 'Verification failed. Check your code.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleContinueAfterBackupCodes() {
    if (!pendingSession) return
    completeSession(pendingSession)
    router.replace(pendingSession.onboardingRoute || '/onboarding/enterprise')
  }

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedSecret(true)
      setTimeout(() => setCopiedSecret(false), 2000)
    } catch {
      // Clipboard API unavailable in non-secure contexts
    }
  }

  // Step 3: Show newly generated backup codes once before entering onboarding
  if (backupCodes && pendingSession) {
    return (
      <div className="space-y-4">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#00B16A]/10 px-2.5 py-1 text-xs font-semibold text-[#00B16A]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            2FA Activated
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#031E49]">
            Save Your Recovery Codes
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            Store these single-use codes securely. They will not be shown again.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 font-mono text-xs font-semibold text-[#031E49]">
          {backupCodes.map((code) => (
            <div key={code} className="rounded-md bg-white px-2.5 py-1.5 text-center shadow-xs">
              {code}
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void copyText(backupCodes.join('\n'))}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#031E49] transition hover:bg-[#F8FAFC]"
          >
            <Copy className="h-3.5 w-3.5" />
            {copiedSecret ? 'Copied!' : 'Copy Codes'}
          </button>
          <button
            type="button"
            onClick={handleContinueAfterBackupCodes}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#00B16A] px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-[#00995b]"
          >
            Continue to Portal
          </button>
        </div>
      </div>
    )
  }

  // Step 2: Mandatory Enterprise 2FA Setup OR 2FA Code Challenge
  if (twoFactorChallenge) {
    return (
      <div className="space-y-3.5">
        <div>
          <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full bg-[#031E49]/8 px-2.5 py-0.5 text-[11px] font-bold text-[#031E49]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#00B16A]" />
            {twoFactorChallenge.twoFactorSetupRequired
              ? 'Mandatory Enterprise 2FA Setup'
              : 'Two-Factor Verification'}
          </div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#031E49] sm:text-2xl">
            {twoFactorChallenge.twoFactorSetupRequired
              ? 'Protect Your Account'
              : 'Enter Authenticator Code'}
          </h1>
          <p className="mt-0.5 text-xs text-slate-600">
            {twoFactorChallenge.twoFactorSetupRequired
              ? 'Scan this QR code in Google Authenticator, Authy, or Microsoft Authenticator.'
              : `Enter the 6-digit code from your authenticator app for ${twoFactorChallenge.user.email}.`}
          </p>
        </div>

        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {twoFactorChallenge.twoFactorSetupRequired && twoFactorSetup && (
          <div className="flex items-center gap-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
            <img
              src={twoFactorSetup.qrCodeDataUrl}
              alt="Authenticator QR Code"
              className="h-28 w-28 shrink-0 rounded-lg border border-slate-200 bg-white p-1"
            />
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Manual Setup Key
              </p>
              <p className="break-all rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-[11px] font-bold text-[#031E49]">
                {twoFactorSetup.secret}
              </p>
              <button
                type="button"
                onClick={() => void copyText(twoFactorSetup.secret)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B5ED7] hover:text-[#031E49]"
              >
                <Copy className="h-3 w-3" />
                {copiedSecret ? 'Secret Copied' : 'Copy Secret Key'}
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleVerifyTwoFactor} noValidate className="space-y-3">
          <div>
            <label
              htmlFor="totp-code"
              className="mb-1 block text-xs font-semibold text-[#061224]"
            >
              6-Digit Code {!twoFactorChallenge.twoFactorSetupRequired && 'or Backup Code'}{' '}
              <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <KeyRound
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="totp-code"
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="123456"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                className="nex-input py-2.5 pl-9 pr-3 font-mono tracking-widest"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#031E49] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#061224] focus:outline-none focus:ring-2 focus:ring-[#00B16A] disabled:cursor-not-allowed disabled:opacity-65"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Verifying...
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4 text-[#00B16A]" />
                {twoFactorChallenge.twoFactorSetupRequired
                  ? 'Activate 2FA & Sign In'
                  : 'Verify & Sign In'}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setTwoFactorChallenge(null)
              setTwoFactorSetup(null)
              setTotpCode('')
              setFormError(null)
            }}
            className="w-full text-center text-xs font-semibold text-slate-500 hover:text-[#031E49]"
          >
            Back to Sign In
          </button>
        </form>
      </div>
    )
  }

  // Step 1: Primary Login Form (matching supplied login design screenshot in official NexCheck palette)
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#031E49] sm:text-[1.75rem]">
          Welcome Back
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Sign in to your NexCheck account to continue
        </p>
      </div>

      {infoMessage && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-[#00B16A]/30 bg-[#00B16A]/10 px-3 py-2.5 text-xs font-medium text-[#031E49]"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#00B16A]" />
          <span>{infoMessage}</span>
        </div>
      )}

      {formError && (
        <div
          role="alert"
          className="space-y-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
          {errorCode === 'EMAIL_NOT_VERIFIED' && (
            <button
              type="button"
              disabled={isResending}
              onClick={handleResendVerification}
              className="ml-6 text-xs font-bold text-[#0B5ED7] underline hover:text-[#031E49] disabled:opacity-60"
            >
              {isResending ? 'Sending verification email...' : 'Resend verification email'}
            </button>
          )}
        </div>
      )}

      <form onSubmit={handleLoginSubmit} noValidate className="space-y-3.5">
        <div>
          <label htmlFor="login-email" className="mb-1 block text-xs font-semibold text-[#061224]">
            Email Address <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="Enter your email address"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }))
              }}
              aria-invalid={Boolean(fieldErrors.email)}
              className={`nex-input py-2.5 pl-9 pr-3 ${fieldErrors.email ? 'nex-input-error' : ''}`}
              required
            />
          </div>
          {fieldErrors.email && (
            <p className="mt-1 text-[11px] font-medium text-red-600">{fieldErrors.email}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="mb-1 block text-xs font-semibold text-[#061224]"
          >
            Password <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }))
              }}
              aria-invalid={Boolean(fieldErrors.password)}
              className={`nex-input py-2.5 pl-9 pr-10 ${fieldErrors.password ? 'nex-input-error' : ''}`}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:text-[#031E49]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {fieldErrors.password && (
            <p className="mt-1 text-[11px] font-medium text-red-600">{fieldErrors.password}</p>
          )}
        </div>

        <div className="flex items-center justify-between pt-0.5">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[#031E49] accent-[#031E49]"
            />
            Remember me
          </label>

          <Link
            href="/forgot-password"
            className="text-xs font-semibold text-[#0B5ED7] transition hover:text-[#031E49]"
          >
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#031E49] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#061224] focus:outline-none focus:ring-2 focus:ring-[#00B16A] focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-65"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Signing In...
            </>
          ) : (
            <>
              <LogIn className="h-4 w-4 text-[#00B16A]" aria-hidden="true" />
              Sign In
            </>
          )}
        </button>
      </form>

      <p className="text-center text-xs text-slate-500">
        New to NexCheck?{' '}
        <Link
          href="/signup"
          className="font-semibold text-[#0B5ED7] transition hover:text-[#031E49]"
        >
          Create an Individual, Business, or Banking account
        </Link>
      </p>
    </div>
  )
}
