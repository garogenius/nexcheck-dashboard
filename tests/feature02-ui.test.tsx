import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { OnboardingShell } from '@/components/onboarding/onboarding-shell'
import { AdminShell } from '@/components/layout/admin-shell'

const mockReplace = vi.fn()
const mockUseAuth = vi.fn()

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace, push: vi.fn() }),
  usePathname: () => '/admin',
}))

vi.mock('@/context/auth-context', () => ({
  useAuth: () => mockUseAuth(),
}))

describe('Feature 02 — Onboarding & Internal Administration UI Tests', () => {
  it('renders OnboardingShell step progress indicator cleanly', () => {
    mockUseAuth.mockReturnValue({
      user: { email: 'ada@nexcheck.ng' },
      logout: vi.fn(),
    })

    render(
      <OnboardingShell
        title="Business Onboarding"
        subtitle="Set up your corporate profile"
        steps={[
          { number: 1, label: 'Welcome' },
          { number: 2, label: 'Business Info' },
          { number: 3, label: 'Complete' },
        ]}
        currentStep={2}
        completedSteps={[1]}
      >
        <div>Step 2 Body</div>
      </OnboardingShell>
    )

    expect(screen.getByText('Business Onboarding')).toBeInTheDocument()
    expect(screen.getByText('Step 2 of 3 (50%)')).toBeInTheDocument()
    expect(screen.getByText('Step 2 Body')).toBeInTheDocument()
  })

  it('filters AdminShell navigation by granular admin permissions and blocks unauthorized modules', () => {
    mockReplace.mockReset()
    mockUseAuth.mockReturnValue({
      user: {
        id: 'admin-1',
        email: 'support@nohhby.ng',
        role: 'SUPPORT_ADMIN',
        isInternalAdmin: true,
        twoFactorEnabled: true,
        onboardingRoute: '/admin',
      },
      permissions: ['admin:dashboard:read', 'admin:users:read', 'admin:orgs:read'],
      twoFactorVerified: true,
      isLoading: false,
      logout: vi.fn(),
    })

    render(
      <AdminShell
        title="Audit Logs"
        requiredPermission="admin:audit:read"
      >
        <div>Secret Audit Data</div>
      </AdminShell>
    )

    expect(screen.getByText('Overview')).toBeInTheDocument()
    expect(screen.getByText('User Management')).toBeInTheDocument()
    expect(screen.queryByText('Platform Settings')).not.toBeInTheDocument()
    expect(screen.queryByText('Administrators')).not.toBeInTheDocument()
    expect(screen.queryByText('Secret Audit Data')).not.toBeInTheDocument()
    expect(screen.getByText(/does not include permission/i)).toBeInTheDocument()
  })

  it('redirects customer accounts away from AdminShell', () => {
    mockReplace.mockReset()
    mockUseAuth.mockReturnValue({
      user: {
        id: 'cust-1',
        email: 'owner@company.ng',
        role: 'BUSINESS_ADMIN',
        accountType: 'BUSINESS_CORPORATE',
        isInternalAdmin: false,
        twoFactorEnabled: false,
        onboardingRoute: '/organizations',
      },
      permissions: ['org:read'],
      twoFactorVerified: false,
      isLoading: false,
      logout: vi.fn(),
    })

    render(
      <AdminShell title="Overview" requiredPermission="admin:dashboard:read">
        <div>Internal Admin Panel</div>
      </AdminShell>
    )

    expect(mockReplace).toHaveBeenCalledWith('/organizations')
    expect(screen.queryByText('Internal Admin Panel')).not.toBeInTheDocument()
  })
})
