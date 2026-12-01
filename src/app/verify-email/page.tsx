'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState, type FormEvent } from 'react'
import { AlertCircle, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react'
import { AuthSplitShell } from '@/components/auth/auth-split-shell'
import { ApiClientError, authApi } from '@/lib/api'
import type { UserProfile } from '@/lib/types'

function VerifyEmailContent() {
  const searchParams = useSearchParams()
  const queryToken = searchParams.get('token') ?? ''

  const [manualToken, setManualToken] = useState('')
  const [status, setStatus] = useState<'idle' | 'verifying' | 'verified' | 'error'>(
    queryToken ? 'verifying' : 'idle'
  )
  const [verifiedUser, setVerifiedUser] = useState<UserProfile | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function runVerification(token: string) {
    setStatus('verifying')
    setError(null)
    try {
      const res = await authApi.verifyEmail(token)
      setVerifiedUser(res.user)
      setStatus('verified')
    } catch (err) {
      setStatus('error')
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Verification failed. Your link may have expired.'
      )
    }
  }

  useEffect(() => {
    if (queryToken) {
      void runVerification(queryToken)
    }
  }, [queryToken])

  function handleManualSubmit(event: FormEvent) {
    event.preventDefault()
    if (!manualToken.trim()) {
      setError('Paste your verification token.')
      return
    }
    void runVerification(manualToken.trim())
  }

  return (
    <div className="space-y-4">
      {status === 'verifying' && (
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-[#00B16A]" />
          <h1 className="text-xl font-extrabold text-[#031E49]">Verifying Your Email...</h1>
          <p className="text-xs text-slate-500">Confirming your NexCheck activation token.</p>
        </div>
      )}

      {status === 'verified' && verifiedUser && (
        <div className="space-y-4">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#00B16A]/15 text-[#00B16A]">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#031E49]">
              Email Verified
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Your account <strong className="text-[#031E49]">{verifiedUser.email}</strong> is now
              active.
            </p>
          </div>
          {verifiedUser.twoFactorRequired && (
            <div className="flex items-start gap-2 rounded-xl border border-[#031E49]/15 bg-[#F8FAFC] p-3 text-xs text-[#031E49]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#00B16A]" />
              <span>
                Sign in next to complete mandatory authenticator 2FA setup for your Banking /
                Enterprise account.
              </span>
            </div>
          )}
          <Link
            href="/login"
            className="flex w-full items-center justify-center rounded-xl bg-[#031E49] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#061224]"
          >
            Continue to Sign In
          </Link>
        </div>
      )}

      {(status === 'idle' || status === 'error') && (
        <div className="space-y-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#031E49]">
              Email Verification
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Open the verification link from your inbox or paste your verification token below.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleManualSubmit} className="space-y-3">
            <input
              type="text"
              placeholder="Paste verification token"
              value={manualToken}
              onChange={(e) => setManualToken(e.target.value)}
              className="nex-input px-3 py-2.5 font-mono text-xs"
              required
            />
            <button
              type="submit"
              className="flex w-full items-center justify-center rounded-xl bg-[#031E49] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#061224]"
            >
              Verify Email Address
            </button>
          </form>
        </div>
      )}
    </div>
  )
}

export default function VerifyEmailPage() {
  return (
    <AuthSplitShell
      topRightPrompt="Already verified?"
      topRightLinkLabel="Sign In"
      topRightHref="/login"
    >
      <Suspense fallback={<div className="text-xs text-slate-500">Loading verification...</div>}>
        <VerifyEmailContent />
      </Suspense>
    </AuthSplitShell>
  )
}
