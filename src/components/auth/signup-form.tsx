'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Phone,
  User,
} from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { ApiClientError, authApi } from '@/lib/api'
import { assetUrl } from '@/lib/assets'
import { evaluatePasswordStrength, validateSignupForm } from '@/lib/validation'

export function SignupForm() {
  const router = useRouter()
  const { user, isLoading: authLoading } = useAuth()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [termsAccepted, setTermsAccepted] = useState(false)

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null)
  const [resendStatus, setResendStatus] = useState<string | null>(null)
  const [isResending, setIsResending] = useState(false)

  useEffect(() => {
    if (!authLoading && user) {
      router.replace(user.onboardingRoute || '/onboarding')
    }
  }, [authLoading, user, router])

  const strength = useMemo(() => evaluatePasswordStrength(password), [password])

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
      fullName,
      email,
      phoneNumber,
      password,
      confirmPassword,
      termsAccepted,
    })
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setIsSubmitting(true)
    try {
      const result = await authApi.register({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        phoneNumber: phoneNumber.trim(),
        password,
        confirmPassword,
        termsAccepted: true,
      })
      setRegisteredEmail(result.user.email)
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
    if (!registeredEmail || isResending) return
    setIsResending(true)
    setResendStatus(null)
    try {
      const res = await authApi.resendVerification(registeredEmail)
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
      {/* Standard Clean Top Header */}
      <header className="shrink-0 border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-2.5 sm:px-6">
          <Link href="/login" aria-label="NexCheck Home" className="flex items-center">
            <img
              src={assetUrl('/brand/nexcheck-logo-light.png')}
              alt="NexCheck"
              className="h-6 w-auto object-contain"
            />
          </Link>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="hidden text-slate-500 sm:inline">Already have an account?</span>
            <Link
              href="/login"
              className="font-semibold text-[#0B5ED7] transition hover:text-[#031E49]"
            >
              Sign in
            </Link>
          </div>
        </div>
      </header>

      {/* Standard Single-Screen Centered Signup Card */}
      <section className="flex flex-1 flex-col items-center justify-center px-4 py-4">
        <div className="w-full max-w-[400px] rounded-xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
          {registeredEmail ? (
            <div className="space-y-3.5">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#00B16A]/10 text-[#00B16A]">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-[#031E49]">Verify your email</h1>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  We sent a verification link to{' '}
                  <strong className="text-[#031E49]">{registeredEmail}</strong>. Confirm your email
                  to sign in and complete KYC/KYB onboarding.
                </p>
              </div>

              {resendStatus && (
                <p className="rounded-lg bg-[#00B16A]/10 px-3 py-2 text-xs font-medium text-[#031E49]">
                  {resendStatus}
                </p>
              )}

              <div className="flex gap-2 pt-1">
                <Link
                  href="/login"
                  className="flex-1 rounded-lg bg-[#031E49] px-3 py-2 text-center text-xs font-semibold text-white transition hover:bg-[#061224]"
                >
                  Go to Sign In
                </Link>
                <button
                  type="button"
                  disabled={isResending}
                  onClick={handleResend}
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#031E49] transition hover:bg-[#F8FAFC] disabled:opacity-60"
                >
                  {isResending ? 'Sending...' : 'Resend Link'}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div>
                <h1 className="text-lg font-bold tracking-tight text-[#031E49]">
                  Create your account
                </h1>
                <p className="mt-0.5 text-xs text-slate-500">
                  Get started with NexCheck. You will choose your account type during KYC/KYB
                  onboarding.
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
                <div>
                  <label
                    htmlFor="signup-name"
                    className="mb-1 block text-xs font-semibold text-[#061224]"
                  >
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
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
                      className={`nex-input py-2 pl-8.5 pr-3 ${fieldErrors.fullName ? 'nex-input-error' : ''}`}
                      required
                    />
                  </div>
                  {fieldErrors.fullName && (
                    <p className="mt-0.5 text-[11px] text-red-600">{fieldErrors.fullName}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="signup-email"
                    className="mb-1 block text-xs font-semibold text-[#061224]"
                  >
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      id="signup-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="name@company.com"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value)
                        clearFieldError('email')
                      }}
                      aria-invalid={Boolean(fieldErrors.email)}
                      className={`nex-input py-2 pl-8.5 pr-3 ${fieldErrors.email ? 'nex-input-error' : ''}`}
                      required
                    />
                  </div>
                  {fieldErrors.email && (
                    <p className="mt-0.5 text-[11px] text-red-600">{fieldErrors.email}</p>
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
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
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
                      className={`nex-input py-2 pl-8.5 pr-3 ${fieldErrors.phoneNumber ? 'nex-input-error' : ''}`}
                      required
                    />
                  </div>
                  {fieldErrors.phoneNumber && (
                    <p className="mt-0.5 text-[11px] text-red-600">{fieldErrors.phoneNumber}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="signup-password"
                      className="mb-1 block text-xs font-semibold text-[#061224]"
                    >
                      Password <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        id="signup-password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="Create password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value)
                          clearFieldError('password')
                        }}
                        aria-invalid={Boolean(fieldErrors.password)}
                        className={`nex-input py-2 pl-8.5 pr-8 ${fieldErrors.password ? 'nex-input-error' : ''}`}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-[#031E49]"
                      >
                        {showPassword ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                    {fieldErrors.password && (
                      <p className="mt-0.5 text-[11px] text-red-600">{fieldErrors.password}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="signup-confirm-password"
                      className="mb-1 block text-xs font-semibold text-[#061224]"
                    >
                      Confirm Password <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        id="signup-confirm-password"
                        name="confirmPassword"
                        type={showConfirmPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="Confirm password"
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value)
                          clearFieldError('confirmPassword')
                        }}
                        aria-invalid={Boolean(fieldErrors.confirmPassword)}
                        className={`nex-input py-2 pl-8.5 pr-8 ${fieldErrors.confirmPassword ? 'nex-input-error' : ''}`}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        aria-label={
                          showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                        }
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-[#031E49]"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                    {fieldErrors.confirmPassword && (
                      <p className="mt-0.5 text-[11px] text-red-600">
                        {fieldErrors.confirmPassword}
                      </p>
                    )}
                  </div>
                </div>

                {password && (
                  <div className="flex items-center gap-2">
                    <div className="grid flex-1 grid-cols-4 gap-1" aria-hidden="true">
                      {[1, 2, 3, 4].map((bar) => (
                        <div
                          key={bar}
                          className={`h-1 rounded-full ${
                            strength.score >= bar ? strengthColors[strength.score] : 'bg-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[11px] font-medium text-slate-500">{strength.label}</span>
                  </div>
                )}

                <div className="pt-0.5">
                  <label className="flex cursor-pointer items-start gap-2 text-xs text-slate-600">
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
                      I agree to the{' '}
                      <span className="font-semibold text-[#0B5ED7]">Terms of Service</span> and{' '}
                      <span className="font-semibold text-[#0B5ED7]">Privacy Policy</span>.
                    </span>
                  </label>
                  {fieldErrors.termsAccepted && (
                    <p className="mt-0.5 text-[11px] text-red-600">{fieldErrors.termsAccepted}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#031E49] px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-[#061224] focus:outline-none focus:ring-2 focus:ring-[#00B16A] disabled:cursor-not-allowed disabled:opacity-65"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Creating Account...
                    </>
                  ) : (
                    'Create Account'
                  )}
                </button>
              </form>
            </div>
          )}
        </div>

        <p className="mt-3 text-center text-[11px] text-slate-500">
          Secure Identity. Trusted Transactions.
        </p>
      </section>
    </main>
  )
}
