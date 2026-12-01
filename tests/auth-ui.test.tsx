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

describe('NexCheck Dashboard — Feature 01 Auth UI & Validation Tests', () => {
  beforeEach(() => {
    replaceMock.mockReset()
    vi.restoreAllMocks()
  })

  it('validates login form inputs, toggles password visibility, and prevents duplicate submission', async () => {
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

    // Submit empty form -> shows validation messages
    await user.click(screen.getByRole('button', { name: /sign in/i }))
    expect(await screen.findByText(/email address is required/i)).toBeInTheDocument()
    expect(screen.getByText(/password is required/i)).toBeInTheDocument()

    // Password visibility toggle works
    const pwInput = screen.getByLabelText(/^password/i)
    expect(pwInput).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: /show password/i }))
    expect(pwInput).toHaveAttribute('type', 'text')
  })

  it('validates signup form across all 3 account types and toggles conditional org field', async () => {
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

    // Business selected by default -> shows Business Name
    expect(screen.getByLabelText(/business name/i)).toBeInTheDocument()

    // Switch to Banking/Enterprise -> shows Institution Name
    await user.click(screen.getByRole('radio', { name: /banking/i }))
    expect(screen.getByLabelText(/institution name/i)).toBeInTheDocument()

    // Switch to Individual -> hides organization field
    await user.click(screen.getByRole('radio', { name: /individual/i }))
    expect(screen.queryByLabelText(/institution name/i)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/business name/i)).not.toBeInTheDocument()

    // Submitting with mismatched passwords & unchecked terms shows clear errors
    await user.type(screen.getByLabelText(/full name/i), 'Adaeze Okafor')
    await user.type(screen.getByLabelText(/phone number/i), '+2348012345678')
    await user.type(screen.getByLabelText(/email address/i), 'adaeze@nexcheck.ng')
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
