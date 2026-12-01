import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AuthProvider } from '@/context/auth-context'
import { LoginForm } from '@/components/auth/login-form'
import { SignupForm } from '@/components/auth/signup-form'
import { AuthSplitShell } from '@/components/auth/auth-split-shell'
import { ProtectedOnboardingView } from '@/components/auth/protected-onboarding-view'

const replaceMock = vi.fn()

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: replaceMock,
    push: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
}))

function mockFetchSequence(responses: Array<{ ok: boolean; status: number; body: unknown }>) {
  let idx = 0
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      const current = responses[Math.min(idx, responses.length - 1)]
      idx += 1
      return {
        ok: current.ok,
        status: current.status,
        json: async () => current.body,
      } as Response
    })
  )
}

describe('NexCheck Dashboard — Feature 01 Auth UI Tests', () => {
  beforeEach(() => {
    replaceMock.mockReset()
    vi.restoreAllMocks()
  })

  it('validates login form inputs and toggles password visibility', async () => {
    mockFetchSequence([
      { ok: false, status: 401, body: { success: false, error: { code: 'UNAUTHORIZED', message: 'No session' } } },
      { ok: false, status: 401, body: { success: false, error: { code: 'REFRESH_TOKEN_MISSING', message: 'No refresh' } } },
    ])

    const user = userEvent.setup()
    render(
      <AuthProvider>
        <AuthSplitShell
          topRightPrompt="Don't have an account?"
          topRightLinkLabel="Create Account"
          topRightHref="/signup"
        >
          <LoginForm />
        </AuthSplitShell>
      </AuthProvider>
    )

    await user.click(screen.getByRole('button', { name: /sign in/i }))
    expect(await screen.findByText(/email address is required/i)).toBeInTheDocument()
    expect(screen.getByText(/password is required/i)).toBeInTheDocument()

    const pwInput = screen.getByLabelText(/^password/i)
    expect(pwInput).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: /show password/i }))
    expect(pwInput).toHaveAttribute('type', 'text')
  })

  it('validates standard single-screen signup form without account type selector', async () => {
    mockFetchSequence([
      { ok: false, status: 401, body: { success: false, error: { code: 'UNAUTHORIZED', message: 'No session' } } },
      { ok: false, status: 401, body: { success: false, error: { code: 'REFRESH_TOKEN_MISSING', message: 'No refresh' } } },
    ])

    const user = userEvent.setup()
    render(
      <AuthProvider>
        <SignupForm />
      </AuthProvider>
    )

    // Account type is deferred to KYC/KYB onboarding, not shown on signup
    expect(screen.queryByRole('radiogroup', { name: /account type/i })).not.toBeInTheDocument()

    await user.type(screen.getByLabelText(/full name/i), 'Adaeze Okafor')
    await user.type(screen.getByLabelText(/email address/i), 'adaeze@nexcheck.ng')
    await user.type(screen.getByLabelText(/phone number/i), '+2348012345678')
    await user.type(screen.getByLabelText(/^password/i), 'N3xCheck!Vault#2026')
    await user.type(screen.getByLabelText(/^confirm password/i), 'DifferentPass!2026')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument()
    expect(screen.getByText(/accept the terms/i)).toBeInTheDocument()
  })

  it('redirects unauthenticated users away from protected onboarding routes to /login', async () => {
    mockFetchSequence([
      { ok: false, status: 401, body: { success: false, error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } } },
      { ok: false, status: 401, body: { success: false, error: { code: 'REFRESH_TOKEN_MISSING', message: 'No refresh' } } },
    ])

    render(
      <AuthProvider>
        <ProtectedOnboardingView
          expectedAccountType="BANKING_ENTERPRISE"
          title="Banking / Enterprise Onboarding"
          subtitle="Protected enterprise page"
          nextSteps={['Step 1']}
        />
      </AuthProvider>
    )

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith('/login')
    })
  })
})
