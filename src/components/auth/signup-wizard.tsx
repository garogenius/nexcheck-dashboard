'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Landmark,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { ApiClientError, authApi } from '@/lib/api'
import { assetUrl } from '@/lib/assets'
import {
  evaluatePasswordStrength,
  validateEmail,
  validatePhoneNumber,
  validateSignupForm,
} from '@/lib/validation'
import type { AccountType } from '@/lib/types'

const ACCOUNT_TIERS: Array<{
  value: AccountType
  title: string
  description: string
  icon: typeof User
}> = [
  {
    value: 'INDIVIDUAL',
    title: 'Individual Account',
    description: 'Personal identity verification and reusable NexPass credential access.',
    icon: User,
  },
  {
    value: 'BUSINESS_CORPORATE',
    title: 'Business / Corporate Account',
    description: 'For fintechs, startups, and companies managing one or more business profiles.',
    icon: Building2,
  },
  {
    value: 'BANKING_ENTERPRISE',
    title: 'Banking / Enterprise Account',
    description: 'For commercial banks, MFBs, and PSPs with mandatory two-factor security.',
    icon: Landmark,
  },
]

const STEP_LABELS = ['Account Type', 'Your Details', 'Security'] as const

export function SignupWizard() {
  const router = useRouter()
  const { user, isLoading: authLoading } = useAuth()

  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [accountType, setAccountType] = useState<AccountType>('BUSINESS_CORPORATE')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [organizationName, setOrganizationName] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [termsAccepted, setTermsAccepted] = useState(false)

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [registeredInfo, setRegisteredInfo] = useState<{
    email: string
    accountType: AccountType
    twoFactorRequired: boolean
  } | null>(null)
  const [resendStatus, setResendStatus] = useState<string | null>(null)
  const [isResending, setIsResending] = useState(false)

  useEffect(() => {
    if (!authLoading && user) {
      router.replace(user.onboardingRoute || '/onboarding/individual')
    }
  }, [authLoading, user, router])

  const needsOrganization =
    accountType === 'BUSINESS_CORPORATE' || accountType === 'BANKING_ENTERPRISE'
  const strength = useMemo(() => evaluatePasswordStrength(password), [password])

  function clearFieldError(name: string) {
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }))
    }
  }

  function handleNextFromStep1() {
    setFormError(null)
    setFieldErrors({})
    setStep(2)
  }

  function handleNextFromStep2() {
    setFormError(null)
    const errors: Record<string, string> = {}

    if (fullName.trim().length < 2) {
      errors.fullName = 'Full name must be at least 2 characters.'
    }
    const emailErr = validateEmail(email)
    if (emailErr) errors.email = emailErr

    const phoneErr = validatePhoneNumber(phoneNumber)
    if (phoneErr) errors.phoneNumber = phoneErr

    if (needsOrganization && organizationName.trim().length < 2) {
      errors.organizationName =
        accountType === 'BANKING_ENTERPRISE'
          ? 'Institution name is required.'
          : 'Business name is required.'
    }

    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return
    setStep(3)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting) return

    setFormError(null)
    const errors = validateSignupForm({
      accountType,
      fullName,
      email,
      phoneNumber,
      organizationName,
      password,
      confirmPassword,
      termsAccepted,
    })
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setIsSubmitting(true)
    try {
      const result = await authApi.register({
        accountType,
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        phoneNumber: phoneNumber.trim(),
        ...(needsOrganization ? { organizationName: organizationName.trim() } : {}),
        password,
        confirmPassword,
        termsAccepted: true,
      })

      setRegisteredInfo({
        email: result.user.email,
        accountType: result.user.accountType,
        twoFactorRequired: result.twoFactorRequired,
      })
    } catch (err) {
      if (err instanceof ApiClientError) {
        setFormError(err.message)
        if (err.fields) {
          setFieldErrors(err.fields)
          if (
            err.fields.email ||
            err.fields.fullName ||
            err.fields.phoneNumber ||
            err.fields.organizationName
          ) {
            setStep(2)
          }
        } else if (err.code === 'EMAIL_ALREADY_EXISTS') {
          setStep(2)
        }
      } else {
        setFormError('Unable to complete registration right now. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleResend() {
    if (!registeredInfo || isResending) return
    setIsResending(true)
    setResendStatus(null)
    try {
      const res = await authApi.resendVerification(registeredInfo.email)
      setResendStatus(res.message)
    } catch (err) {
      setResendStatus(
        err instanceof ApiClientError ? err.message : 'Unable to resend verification link.'
      )
    } finally {
      setIsResending(false)
    }
  }

  const strengthColors = [
    'bg-slate-200',
    'bg-red-500',
    'bg-amber-500',
    'bg-[#0B5ED7]',
    'bg-[#00B16A]',
  ]

  return (
    <main className="flex min-h-[100dvh] w-full flex-col bg-[#F8FAFC] lg:h-[100dvh] lg:overflow-hidden">
      {/* Top Enterprise Header Bar with Horizontal 3-Step Indicator */}
      <header className="shrink-0 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link href="/login" aria-label="NexCheck Home" className="flex shrink-0 items-center">
            <img
              src={assetUrl('/brand/nexcheck-logo-light.png')}
              alt="NexCheck"
              className="h-7 w-auto object-contain sm:h-8"
            />
          </Link>

          {/* Desktop 3-Step Progress Header */}
          {!registeredInfo && (
            <nav aria-label="Registration steps" className="hidden items-center gap-2 md:flex">
              {STEP_LABELS.map((label, idx) => {
                const stepNum = (idx + 1) as 1 | 2 | 3
                const isActive = step === stepNum
                const isDone = step > stepNum
                return (
                  <div key={label} className="flex items-center gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          isDone
                            ? 'bg-[#00B16A] text-white'
                            : isActive
                              ? 'bg-[#031E49] text-white'
                              : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {isDone ? <Check className="h-3.5 w-3.5" /> : stepNum}
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          isActive ? 'text-[#031E49]' : isDone ? 'text-[#00B16A]' : 'text-slate-500'
                        }`}
                      >
                        {label}
                      </span>
                    </div>
                    {idx < STEP_LABELS.length - 1 && (
                      <span
                        className={`h-px w-8 ${isDone ? 'bg-[#00B16A]' : 'bg-slate-200'}`}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                )
              })}
            </nav>
          )}

          <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs sm:text-[13px]">
            <span className="hidden text-slate-500 sm:inline">Already have an account?</span>
            <Link
              href="/login"
              className="inline-flex items-center gap-1 font-semibold text-[#0B5ED7] transition hover:text-[#031E49]"
            >
              Sign In
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      {/* Centered Multi-Step Card Workspace — fits cleanly on 1 display screen on desktop & mobile */}
      <section className="flex flex-1 flex-col items-center justify-center px-4 py-4 sm:px-6">
        <div className="w-full max-w-[540px] rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-7">
          {registeredInfo ? (
            <div className="space-y-4">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#00B16A]/12 text-[#00B16A]">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-[#031E49]">
                  Verify Your Email
                </h1>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  We sent an activation link to{' '}
                  <strong className="text-[#031E49]">{registeredInfo.email}</strong>. Open the link
                  to activate your account and begin onboarding.
                </p>
              </div>

              {registeredInfo.twoFactorRequired && (
                <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs text-[#031E49]">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#00B16A]" />
                  <span>
                    Banking and Enterprise accounts require authenticator-based 2FA setup on first
                    sign-in.
                  </span>
                </div>
              )}

              {resendStatus && (
                <p className="rounded-xl bg-[#00B16A]/10 px-3.5 py-2.5 text-xs font-medium text-[#031E49]">
                  {resendStatus}
                </p>
              )}

              <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
                <Link
                  href="/login"
                  className="flex-1 rounded-xl bg-[#031E49] px-4 py-3 text-center text-sm font-bold text-white transition hover:bg-[#061224]"
                >
                  Go to Sign In
                </Link>
                <button
                  type="button"
                  disabled={isResending}
                  onClick={handleResend}
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-[#031E49] transition hover:bg-[#F8FAFC] disabled:opacity-60"
                >
                  {isResending ? 'Sending...' : 'Resend Link'}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {/* Mobile Step Progress Bar */}
              <div className="md:hidden">
                <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-[#031E49]">
                  <span>
                    Step {step} of 3 — {STEP_LABELS[step - 1]}
                  </span>
                  <span className="text-slate-400">{Math.round((step / 3) * 100)}%</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">
                  {[1, 2, 3].map((s) => (
                    <div
                      key={s}
                      className={`h-1.5 rounded-full ${
                        s < step
                          ? 'bg-[#00B16A]'
                          : s === step
                            ? 'bg-[#031E49]'
                            : 'bg-slate-200'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* STEP 1: Choose Account Type */}
              {step === 1 && (
                <div className="space-y-4">
                  <div>
                    <h1 className="text-xl font-extrabold tracking-tight text-[#031E49] sm:text-2xl">
                      Create Your NexCheck Account
                    </h1>
                    <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                      Choose the account type that matches how you will use NexCheck.
                    </p>
                  </div>

                  <div className="space-y-2.5" role="radiogroup" aria-label="Account Type">
                    {ACCOUNT_TIERS.map(({ value, title, description, icon: Icon }) => {
                      const selected = accountType === value
                      return (
                        <button
                          key={value}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => setAccountType(value)}
                          className={`flex w-full items-center gap-3.5 rounded-xl border p-3.5 text-left transition focus:outline-none focus:ring-2 focus:ring-[#0B5ED7] ${
                            selected
                              ? 'border-[#031E49] bg-[#031E49]/[0.03] ring-1 ring-[#031E49]'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <span
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                              selected
                                ? 'bg-[#031E49] text-[#00B16A]'
                                : 'bg-[#F8FAFC] text-slate-500'
                            }`}
                          >
                            <Icon className="h-5 w-5" aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-bold text-[#031E49]">{title}</div>
                            <p className="mt-0.5 text-xs leading-snug text-slate-500">
                              {description}
                            </p>
                          </div>
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                              selected
                                ? 'border-[#00B16A] bg-[#00B16A] text-white'
                                : 'border-slate-300 bg-white'
                            }`}
                            aria-hidden="true"
                          >
                            {selected && <Check className="h-3 w-3" />}
                          </span>
                        </button>
                      )
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={handleNextFromStep1}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#031E49] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#061224] focus:outline-none focus:ring-2 focus:ring-[#00B16A]"
                  >
                    Continue
                    <ArrowRight className="h-4 w-4 text-[#00B16A]" aria-hidden="true" />
                  </button>
                </div>
              )}

              {/* STEP 2: Personal & Organization Details */}
              {step === 2 && (
                <div className="space-y-3.5">
                  <div>
                    <h1 className="text-xl font-extrabold tracking-tight text-[#031E49] sm:text-2xl">
                      Account Details
                    </h1>
                    <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                      Enter your contact information to set up your account.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label
                        htmlFor="signup-name"
                        className="mb-1 block text-xs font-semibold text-[#061224]"
                      >
                        Full Name <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="signup-name"
                          name="fullName"
                          type="text"
                          autoComplete="name"
                          placeholder="Adaeze Okafor"
                          value={fullName}
                          onChange={(e) => {
                            setFullName(e.target.value)
                            clearFieldError('fullName')
                          }}
                          aria-invalid={Boolean(fieldErrors.fullName)}
                          className={`nex-input py-2.5 pl-10 pr-3.5 ${fieldErrors.fullName ? 'nex-input-error' : ''}`}
                          required
                        />
                      </div>
                      {fieldErrors.fullName && (
                        <p className="mt-1 text-xs text-red-600">{fieldErrors.fullName}</p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="signup-email"
                          className="mb-1 block text-xs font-semibold text-[#061224]"
                        >
                          Email Address <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <input
                            id="signup-email"
                            name="email"
                            type="email"
                            autoComplete="email"
                            placeholder={needsOrganization ? 'work@company.ng' : 'you@example.com'}
                            value={email}
                            onChange={(e) => {
                              setEmail(e.target.value)
                              clearFieldError('email')
                            }}
                            aria-invalid={Boolean(fieldErrors.email)}
                            className={`nex-input py-2.5 pl-10 pr-3.5 ${fieldErrors.email ? 'nex-input-error' : ''}`}
                            required
                          />
                        </div>
                        {fieldErrors.email && (
                          <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="signup-phone"
                          className="mb-1 block text-xs font-semibold text-[#061224]"
                        >
                          Phone Number <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <input
                            id="signup-phone"
                            name="phoneNumber"
                            type="tel"
                            autoComplete="tel"
                            placeholder="+2348012345678"
                            value={phoneNumber}
                            onChange={(e) => {
                              setPhoneNumber(e.target.value)
                              clearFieldError('phoneNumber')
                            }}
                            aria-invalid={Boolean(fieldErrors.phoneNumber)}
                            className={`nex-input py-2.5 pl-10 pr-3.5 ${fieldErrors.phoneNumber ? 'nex-input-error' : ''}`}
                            required
                          />
                        </div>
                        {fieldErrors.phoneNumber && (
                          <p className="mt-1 text-xs text-red-600">{fieldErrors.phoneNumber}</p>
                        )}
                      </div>
                    </div>

                    {needsOrganization && (
                      <div>
                        <label
                          htmlFor="signup-org"
                          className="mb-1 block text-xs font-semibold text-[#061224]"
                        >
                          {accountType === 'BANKING_ENTERPRISE'
                            ? 'Institution Name'
                            : 'Business Name'}{' '}
                          <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <Building2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <input
                            id="signup-org"
                            name="organizationName"
                            type="text"
                            autoComplete="organization"
                            placeholder={
                              accountType === 'BANKING_ENTERPRISE'
                                ? 'Meridian Commercial Bank Plc'
                                : 'PayBridge Fintech Ltd'
                            }
                            value={organizationName}
                            onChange={(e) => {
                              setOrganizationName(e.target.value)
                              clearFieldError('organizationName')
                            }}
                            aria-invalid={Boolean(fieldErrors.organizationName)}
                            className={`nex-input py-2.5 pl-10 pr-3.5 ${fieldErrors.organizationName ? 'nex-input-error' : ''}`}
                            required
                          />
                        </div>
                        {fieldErrors.organizationName && (
                          <p className="mt-1 text-xs text-red-600">
                            {fieldErrors.organizationName}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#031E49] transition hover:bg-[#F8FAFC]"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={handleNextFromStep2}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#031E49] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#061224]"
                    >
                      Continue
                      <ArrowRight className="h-4 w-4 text-[#00B16A]" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3: Password & Terms */}
              {step === 3 && (
                <div className="space-y-3.5">
                  <div>
                    <h1 className="text-xl font-extrabold tracking-tight text-[#031E49] sm:text-2xl">
                      Secure Your Account
                    </h1>
                    <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                      Create a strong password and accept our terms to finish registration.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label
                        htmlFor="signup-password"
                        className="mb-1 block text-xs font-semibold text-[#061224]"
                      >
                        Password <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="signup-password"
                          name="password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="Min. 8 chars with uppercase, number & symbol"
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value)
                            clearFieldError('password')
                          }}
                          aria-invalid={Boolean(fieldErrors.password)}
                          className={`nex-input py-2.5 pl-10 pr-11 ${fieldErrors.password ? 'nex-input-error' : ''}`}
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#031E49]"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                      {fieldErrors.password && (
                        <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>
                      )}

                      <div className="mt-2 flex items-center gap-2">
                        <div className="grid flex-1 grid-cols-4 gap-1" aria-hidden="true">
                          {[1, 2, 3, 4].map((bar) => (
                            <div
                              key={bar}
                              className={`h-1 rounded-full ${
                                password && strength.score >= bar
                                  ? strengthColors[strength.score]
                                  : 'bg-slate-200'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-[11px] font-medium text-slate-500">
                          {password ? strength.label : 'Strength'}
                        </span>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="signup-confirm-password"
                        className="mb-1 block text-xs font-semibold text-[#061224]"
                      >
                        Confirm Password <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="signup-confirm-password"
                          name="confirmPassword"
                          type={showConfirmPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="Re-enter your password"
                          value={confirmPassword}
                          onChange={(e) => {
                            setConfirmPassword(e.target.value)
                            clearFieldError('confirmPassword')
                          }}
                          aria-invalid={Boolean(fieldErrors.confirmPassword)}
                          className={`nex-input py-2.5 pl-10 pr-11 ${fieldErrors.confirmPassword ? 'nex-input-error' : ''}`}
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((prev) => !prev)}
                          aria-label={
                            showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#031E49]"
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                      {fieldErrors.confirmPassword && (
                        <p className="mt-1 text-xs text-red-600">{fieldErrors.confirmPassword}</p>
                      )}
                    </div>

                    <div>
                      <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-600">
                        <input
                          type="checkbox"
                          checked={termsAccepted}
                          onChange={(e) => {
                            setTermsAccepted(e.target.checked)
                            clearFieldError('termsAccepted')
                          }}
                          className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#031E49]"
                        />
                        <span>
                          I accept the NexCheck{' '}
                          <span className="font-semibold text-[#0B5ED7]">Terms of Service</span> and{' '}
                          <span className="font-semibold text-[#0B5ED7]">Privacy Policy</span>.
                        </span>
                      </label>
                      {fieldErrors.termsAccepted && (
                        <p className="mt-1 text-xs text-red-600">{fieldErrors.termsAccepted}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#031E49] transition hover:bg-[#F8FAFC]"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#031E49] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#061224] focus:outline-none focus:ring-2 focus:ring-[#00B16A] disabled:cursor-not-allowed disabled:opacity-65"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Creating Account...
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="h-4 w-4 text-[#00B16A]" aria-hidden="true" />
                          Create Account
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </form>
          )}
        </div>

        <p className="mt-4 text-center text-xs text-slate-500">
          Secure Identity. Trusted Transactions. · Nohhby Technologies Limited
        </p>
      </section>
    </main>
  )
}
