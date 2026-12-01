'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense, useState, type FormEvent } from 'react'
import { CheckCircle2, Eye, EyeOff, Loader2, Lock } from 'lucide-react'
import { AuthSplitShell } from '@/components/auth/auth-split-shell'
import { useToast } from '@/context/toast-context'
import { ApiClientError, authApi } from '@/lib/api'
import { evaluatePasswordStrength } from '@/lib/validation'

function ResetPasswordContent() {
  const searchParams = useSearchParams()
  const toast = useToast()
  const initialToken = searchParams.get('token') ?? ''

  const [token, setToken] = useState(initialToken)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting) return

    if (!token.trim()) {
      toast.error('Reset token is missing. Open the link from your email.')
      return
    }
    const strength = evaluatePasswordStrength(password)
    if (!strength.valid) {
      toast.error(strength.message ?? 'Choose a stronger password.')
      return
    }
    if (password !== confirmPassword) {
      toast.error('Passwords do not match.')
      return
    }

    setIsSubmitting(true)
    try {
      const res = await authApi.resetPassword({
        token: token.trim(),
        password,
        confirmPassword,
      })
      setSuccessMessage(res.message)
      toast.success(res.message)
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Unable to reset password. Request a new link.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-3.5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#031E49]">
          Set New Password
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Choose a strong password. All previous sessions will be signed out.
        </p>
      </div>

      {successMessage ? (
        <div className="space-y-3.5">
          <div className="flex items-start gap-2 text-xs text-slate-600">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#00B16A]" />
            <span>{successMessage}</span>
          </div>
          <Link
            href="/login"
            className="flex w-full items-center justify-center rounded-lg bg-[#031E49] px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-[#061224]"
          >
            Sign In with New Password
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-3">

          {!initialToken && (
            <div>
              <label htmlFor="reset-token" className="mb-1 block text-xs font-semibold text-[#061224]">
                Recovery Token <span className="text-red-500">*</span>
              </label>
              <input
                id="reset-token"
                type="text"
                placeholder="Paste reset token from email"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="nex-input px-3 py-2 font-mono text-xs"
                required
              />
            </div>
          )}

          <div>
            <label htmlFor="reset-password" className="mb-1 block text-xs font-semibold text-[#061224]">
              New Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                id="reset-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Min. 8 chars with upper, number & symbol"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="nex-input py-2 pl-8.5 pr-9"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
              >
                {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="reset-confirm" className="mb-1 block text-xs font-semibold text-[#061224]">
              Confirm New Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                id="reset-confirm"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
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
                Updating Password...
              </>
            ) : (
              'Update Password'
            )}
          </button>
        </form>
      )}
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <AuthSplitShell
      topRightPrompt="Back to portal?"
      topRightLinkLabel="Sign In"
      topRightHref="/login"
    >
      <Suspense fallback={<div className="text-xs text-slate-500">Loading recovery form...</div>}>
        <ResetPasswordContent />
      </Suspense>
    </AuthSplitShell>
  )
}
