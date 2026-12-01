'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, Mail } from 'lucide-react'
import { AuthSplitShell } from '@/components/auth/auth-split-shell'
import { ApiClientError, authApi } from '@/lib/api'
import { validateEmail } from '@/lib/validation'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting) return

    const emailErr = validateEmail(email)
    if (emailErr) {
      setError(emailErr)
      return
    }

    setError(null)
    setIsSubmitting(true)
    try {
      const res = await authApi.forgotPassword(email.trim().toLowerCase())
      setSubmittedMessage(res.message)
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to submit password recovery request.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthSplitShell
      topRightPrompt="Remembered your password?"
      topRightLinkLabel="Sign In"
      topRightHref="/login"
    >
      <div className="space-y-3.5">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#031E49]">
            Reset Your Password
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Enter your account email and we will send secure recovery instructions.
          </p>
        </div>

        {submittedMessage ? (
          <div className="space-y-3.5">
            <div className="flex items-start gap-2 rounded-lg border border-[#00B16A]/30 bg-[#00B16A]/10 p-3 text-xs font-medium text-[#031E49]">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00B16A]" />
              <span>{submittedMessage}</span>
            </div>
            <Link
              href="/login"
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#031E49] px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-[#061224]"
            >
              Return to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-3">
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="forgot-email" className="mb-1 block text-xs font-semibold text-[#061224]">
                Email Address <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  id="forgot-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="nex-input py-2 pl-8.5 pr-3"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#031E49] px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-[#061224] disabled:opacity-65"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Sending Recovery Link...
                </>
              ) : (
                'Send Reset Link'
              )}
            </button>

            <Link
              href="/login"
              className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#031E49]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Sign In
            </Link>
          </form>
        )}
      </div>
    </AuthSplitShell>
  )
}
