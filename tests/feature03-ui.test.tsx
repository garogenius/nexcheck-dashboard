import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Building2, LayoutDashboard } from 'lucide-react'
import { OnboardingShell } from '@/components/onboarding/onboarding-shell'
import { ImageUploadField } from '@/components/ui/image-upload-field'
import { RoleDashboardShell } from '@/components/dashboard/role-dashboard-shell'
import { AdminShell, ADMIN_NAV } from '@/components/layout/admin-shell'

const mockReplace = vi.fn()
const mockUseAuth = vi.fn()

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace, push: vi.fn() }),
  usePathname: () => '/dashboard/business',
}))

vi.mock('@/context/auth-context', () => ({
  useAuth: () => mockUseAuth(),
}))

vi.mock('@/lib/api', () => ({
  ApiClientError: class extends Error {},
  uploadsApi: { uploadImage: vi.fn() },
  organizationsApi: {
    list: vi.fn().mockResolvedValue({
      activeOrganizationId: 'org-1',
      defaultOrganizationId: 'org-1',
      organizations: [
        {
          id: 'org-1',
          legalName: 'Nohhby Pay Technologies Ltd',
          verificationStatus: 'APPROVED',
          membership: { role: 'OWNER' },
        },
        {
          id: 'org-2',
          legalName: 'Nohhby Commerce Hub Ltd',
          verificationStatus: 'PENDING_REVIEW',
          membership: { role: 'OWNER' },
        },
      ],
    }),
    switchActive: vi.fn(),
  },
}))

describe('Feature 03 — Role-Based Dashboards, Left-Side Onboarding Menu & File Upload Tests', () => {
  it('renders OnboardingShell step progress as a left-side vertical navigation menu', () => {
    mockUseAuth.mockReturnValue({
      user: { email: 'business.demo@nexcheck.ng' },
      logout: vi.fn(),
    })

    const { container } = render(
      <OnboardingShell
        title="Business Onboarding"
        subtitle="Configure your corporate workspace"
        steps={[
          { number: 1, label: 'Welcome' },
          { number: 2, label: 'Business Info' },
          { number: 3, label: 'Representative' },
        ]}
        currentStep={2}
        completedSteps={[1]}
      >
        <div>Business Form Panel</div>
      </OnboardingShell>
    )

    const sidebar = container.querySelector('aside')
    expect(sidebar).not.toBeNull()
    expect(screen.getByText('Business Info')).toBeInTheDocument()
    expect(screen.getByText('Business Form Panel')).toBeInTheDocument()
  })

  it('renders ImageUploadField as a real image file input instead of a text URL input', () => {
    const { container } = render(
      <ImageUploadField
        id="company-logo"
        label="Company Logo"
        purpose="ORGANIZATION_LOGO"
        value=""
        onChange={vi.fn()}
      />
    )

    const fileInput = container.querySelector('input[type="file"]')
    expect(fileInput).not.toBeNull()
    expect(fileInput?.getAttribute('accept')).toContain('image/png')
    expect(container.querySelector('input[type="url"]')).toBeNull()
    expect(screen.getByText('Company Logo')).toBeInTheDocument()
  })

  it('blocks Individual accounts from accessing Business Dashboard via RoleDashboardShell', () => {
    mockReplace.mockReset()
    mockUseAuth.mockReturnValue({
      user: {
        id: 'ind-1',
        email: 'individual.demo@nexcheck.ng',
        fullName: 'Adaeze Okafor',
        role: 'INDIVIDUAL_USER',
        accountType: 'INDIVIDUAL',
        isInternalAdmin: false,
        onboardingCompleted: true,
        onboardingRoute: '/dashboard/individual',
      },
      isLoading: false,
      logout: vi.fn(),
      restoreSession: vi.fn(),
    })

    render(
      <RoleDashboardShell
        expectedAccountType="BUSINESS_CORPORATE"
        portalLabel="Business Console"
        title="Business Overview"
        navItems={[
          { id: 'overview', label: 'Overview', icon: LayoutDashboard },
          { id: 'organization', label: 'Organization', icon: Building2 },
        ]}
        activeSection="overview"
        onSelectSection={vi.fn()}
      >
        <div>Confidential Business Analytics</div>
      </RoleDashboardShell>
    )

    expect(mockReplace).toHaveBeenCalledWith('/dashboard/individual')
    expect(screen.queryByText('Confidential Business Analytics')).not.toBeInTheDocument()
  })

  it('renders all 10 Section 8 Command Center items in AdminShell for Super Admin', () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 'admin-super',
        email: 'admin.demo@nexcheck.ng',
        role: 'SUPER_ADMIN',
        isInternalAdmin: true,
        twoFactorEnabled: true,
        onboardingRoute: '/admin',
      },
      permissions: ADMIN_NAV.map((n) => n.permission),
      twoFactorVerified: true,
      isLoading: false,
      logout: vi.fn(),
    })

    render(
      <AdminShell title="Platform Overview" requiredPermission="admin:dashboard:read">
        <div>Command Center Content</div>
      </AdminShell>
    )

    expect(ADMIN_NAV).toHaveLength(10)
    for (const item of ADMIN_NAV) {
      expect(screen.getAllByText(item.label).length).toBeGreaterThanOrEqual(1)
    }
    expect(screen.getByText('Command Center Content')).toBeInTheDocument()
  })
})
