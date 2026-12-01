'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  AlertCircle,
  Building2,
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
import { evaluatePasswordStrength, validateSignupForm } from '@/lib/validation'
import type { AccountType } from '@/lib/types'

const ACCOUNT_TYPE_OPTIONS: Array<{
  value: AccountType
  title: string
  subtitle: string
  icon: typeof User
}> = [
  {
    value: 'INDIVIDUAL',
    title: 'Individual',
    subtitle: 'Personal ID',
    icon: User,
  },
  {
    value: 'BUSINESS_CORPORATE',
    title: 'Business',
    subtitle: 'Corporate / KYC',
    icon: Building2,
  },
  {
    value: 'BANKING_ENTERPRISE',
    title: 'Banking',
    subtitle: 'Enterprise · 2FA',
    icon: Landmark,
  },
]

export function SignupForm() {
  const router = useRouter()
  const { user, isLoading: authLoading } = useAuth()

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

  const strength = useMemo(() => evaluatePasswordStrength(password), [password])
  const needsOrganization =
    accountType === 'BUSINESS_CORPORATE' || accountType === 'BANKING_ENTERPRISE'

  function clearFieldError(name: string) {
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }))
    }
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
        if (err.fields) setFieldErrors(err.fields)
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

  if (registeredInfo) {
    return (
      <div className="space-y-4">
        <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#00B16A]/15 text-[#00B16A]">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#031E49]">
            Verify Your Email
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            We sent an activation link to{' '}
            <strong className="text-[#031E49]">{registeredInfo.email}</strong>. Confirm your email
            to activate your{' '}
            <strong className="text-[#031E49]">
              {registeredInfo.accountType.replace('_', ' / ')}
            </strong>{' '}
            account.
          </p>
        </div>

        {registeredInfo.twoFactorRequired && (
          <div className="flex items-start gap-2 rounded-xl border border-[#031E49]/15 bg-[#F8FAFC] p-3 text-xs text-[#031E49]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#00B16A]" />
            <span>
              <strong>Banking / Enterprise Security:</strong> You will set up authenticator-based
              2FA immediately upon your first sign-in.
            </span>
          </div>
        )}

        {resendStatus && (
          <p className="rounded-lg bg-[#00B16A]/10 px-3 py-2 text-xs font-medium text-[#031E49]">
            {resendStatus}
          </p>
        )}

        <div className="flex items-center gap-2.5">
          <Link
            href="/login"
            className="flex-1 rounded-xl bg-[#031E49] px-4 py-2.5 text-center text-xs font-bold text-white transition hover:bg-[#061224]"
          >
            Go to Sign In
          </Link>
          <button
            type="button"
            disabled={isResending}
            onClick={handleResend}
            className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-[#031E49] transition hover:bg-[#F8FAFC] disabled:opacity-60"
          >
            {isResending ? 'Sending...' : 'Resend Link'}
          </button>
        </div>
      </div>
    )
  }

  const strengthColors = [
    'bg-slate-200',
    'bg-red-500',
    'bg-amber-500',
    'bg-[#0B5ED7]',
    'bg-[#00B16A]',
  ]

  return (
    <div className="space-y-2.5">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-[#031E49] sm:text-[1.5rem]">
          Create Your Account
        </h1>
        <p className="text-xs text-slate-500">
          Select your account tier to begin secure onboarding
        </p>
      </div>

      {formError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-2.5">
        {/* Account Type Selector (3 distinct tiers in compact 1-row grid) */}
        <fieldset>
          <legend className="mb-1 block text-[11px] font-semibold text-[#061224]">
            Account Type <span className="text-red-500">*</span>
          </legend>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Account Type">
            {ACCOUNT_TYPE_OPTIONS.map(({ value, title, subtitle, icon: Icon }) => {
              const selected = accountType === value
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    setAccountType(value)
                    clearFieldError('accountType')
                    clearFieldError('organizationName')
                  }}
                  className={`flex flex-col items-start rounded-lg border px-2.5 py-2 text-left transition focus:outline-none focus:ring-2 focus:ring-[#0B5ED7] ${
                    selected
                      ? 'border-[#031E49] bg-[#031E49]/5 ring-1 ring-[#031E49]'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <Icon
                      className={`h-3.5 w-3.5 ${selected ? 'text-[#00B16A]' : 'text-slate-400'}`}
                      aria-hidden="true"
                    />
                    {selected && (
                      <span className="h-2 w-2 rounded-full bg-[#00B16A]" aria-hidden="true" />
                    )}
                  </div>
                  <span className="mt-1 text-xs font-bold leading-tight text-[#031E49]">
                    {title}
                  </span>
                  <span className="text-[10px] leading-tight text-slate-500">{subtitle}</span>
                </button>
              )
            })}
          </div>
          {fieldErrors.accountType && (
            <p className="mt-0.5 text-[11px] text-red-600">{fieldErrors.accountType}</p>
          )}
        </fieldset>

        {/* Row 1: Full Name + Phone Number */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div>
            <label htmlFor="signup-name" className="mb-0.5 block text-[11px] font-semibold text-[#061224]">
              Full Name <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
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
                className={`nex-input py-2 pl-8 pr-2.5 text-xs ${fieldErrors.fullName ? 'nex-input-error' : ''}`}
                required
              />
            </div>
            {fieldErrors.fullName && (
              <p className="mt-0.5 text-[10px] text-red-600">{fieldErrors.fullName}</p>
            )}
          </div>

          <div>
            <label htmlFor="signup-phone" className="mb-0.5 block text-[11px] font-semibold text-[#061224]">
              Phone Number <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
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
                className={`nex-input py-2 pl-8 pr-2.5 text-xs ${fieldErrors.phoneNumber ? 'nex-input-error' : ''}`}
                required
              />
            </div>
            {fieldErrors.phoneNumber && (
              <p className="mt-0.5 text-[10px] text-red-600">{fieldErrors.phoneNumber}</p>
            )}
          </div>
        </div>

        {/* Row 2: Email + Conditional Organization Name */}
        <div className={`grid grid-cols-1 gap-2 ${needsOrganization ? 'sm:grid-cols-2' : ''}`}>
          <div>
            <label htmlFor="signup-email" className="mb-0.5 block text-[11px] font-semibold text-[#061224]">
              Email Address <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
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
                className={`nex-input py-2 pl-8 pr-2.5 text-xs ${fieldErrors.email ? 'nex-input-error' : ''}`}
                required
              />
            </div>
            {fieldErrors.email && (
              <p className="mt-0.5 text-[10px] text-red-600">{fieldErrors.email}</p>
            )}
          </div>

          {needsOrganization && (
            <div>
              <label htmlFor="signup-org" className="mb-0.5 block text-[11px] font-semibold text-[#061224]">
                {accountType === 'BANKING_ENTERPRISE' ? 'Institution Name' : 'Business Name'}{' '}
                <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Building2 className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  id="signup-org"
                  name="organizationName"
                  type="text"
                  autoComplete="organization"
                  placeholder={
                    accountType === 'BANKING_ENTERPRISE'
                      ? 'Meridian Bank Plc'
                      : 'PayBridge Fintech Ltd'
                  }
                  value={organizationName}
                  onChange={(e) => {
                    setOrganizationName(e.target.value)
                    clearFieldError('organizationName')
                  }}
                  aria-invalid={Boolean(fieldErrors.organizationName)}
                  className={`nex-input py-2 pl-8 pr-2.5 text-xs ${fieldErrors.organizationName ? 'nex-input-error' : ''}`}
                  required
                />
              </div>
              {fieldErrors.organizationName && (
                <p className="mt-0.5 text-[10px] text-red-600">{fieldErrors.organizationName}</p>
              )}
            </div>
          )}
        </div>

        {/* Row 3: Password + Confirm Password */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div>
            <label htmlFor="signup-password" className="mb-0.5 block text-[11px] font-semibold text-[#061224]">
              Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                id="signup-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Min. 8 chars, strong"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  clearFieldError('password')
                }}
                aria-invalid={Boolean(fieldErrors.password)}
                className={`nex-input py-2 pl-8 pr-8 text-xs ${fieldErrors.password ? 'nex-input-error' : ''}`}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#031E49]"
              >
                {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="mt-0.5 text-[10px] text-red-600">{fieldErrors.password}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="signup-confirm-password"
              className="mb-0.5 block text-[11px] font-semibold text-[#061224]"
            >
              Confirm Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                id="signup-confirm-password"
                name="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value)
                  clearFieldError('confirmPassword')
                }}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                className={`nex-input py-2 pl-8 pr-8 text-xs ${fieldErrors.confirmPassword ? 'nex-input-error' : ''}`}
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#031E49]"
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
            {fieldErrors.confirmPassword && (
              <p className="mt-0.5 text-[10px] text-red-600">{fieldErrors.confirmPassword}</p>
            )}
          </div>
        </div>

        {/* Slim Inline Password Strength Indicator */}
        <div className="flex items-center gap-2">
          <div className="grid flex-1 grid-cols-4 gap-1" aria-hidden="true">
            {[1, 2, 3, 4].map((step) => (
              <div
                key={step}
                className={`h-1 rounded-full transition-colors ${
                  password && strength.score >= step
                    ? strengthColors[strength.score]
                    : 'bg-slate-200'
                }`}
              />
            ))}
          </div>
          <span className="text-[10px] font-semibold text-slate-500">
            {password ? strength.label : '8+ chars · Upper · Lower · Number · Symbol'}
          </span>
        </div>

        {/* Terms & Conditions */}
        <div>
          <label className="flex cursor-pointer items-start gap-2 text-[11px] text-slate-600">
            <input
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => {
                setTermsAccepted(e.target.checked)
                clearFieldError('termsAccepted')
              }}
              className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 accent-[#031E49]"
            />
            <span>
              I accept the NexCheck{' '}
              <span className="font-semibold text-[#0B5ED7]">Terms of Service</span> and{' '}
              <span className="font-semibold text-[#0B5ED7]">Privacy Policy</span>.
            </span>
          </label>
          {fieldErrors.termsAccepted && (
            <p className="mt-0.5 text-[10px] text-red-600">{fieldErrors.termsAccepted}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#031E49] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#061224] focus:outline-none focus:ring-2 focus:ring-[#00B16A] focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-65"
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
      </form>
    </div>
  )
}
