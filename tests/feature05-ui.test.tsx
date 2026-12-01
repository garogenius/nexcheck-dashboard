import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import DeveloperPortalPage from '@/app/developer/page'
import AdminEntitlementsPage from '@/app/admin/entitlements/page'
import { ADMIN_NAV } from '@/components/layout/admin-shell'

const mockReplace = vi.fn()
const mockPush = vi.fn()
const mockShowToast = vi.fn()
const mockUseAuth = vi.fn()

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace, push: mockPush }),
  usePathname: () => '/developer',
}))

vi.mock('@/context/auth-context', () => ({
  useAuth: () => mockUseAuth(),
}))

vi.mock('@/context/toast-context', () => ({
  useToast: () => ({
    push: mockShowToast,
    success: mockShowToast,
    error: mockShowToast,
    info: mockShowToast,
    warning: mockShowToast,
    dismiss: vi.fn(),
  }),
}))

const mockDeveloperApi = {
  getCatalogue: vi.fn(),
  getEntitlements: vi.fn(),
  listRequests: vi.fn(),
  listApiKeys: vi.fn(),
  submitAccessRequest: vi.fn(),
  createApiKey: vi.fn(),
}

const mockAdminEntitlementsApi = {
  getOverview: vi.fn(),
  listAccessRequests: vi.fn(),
  listCatalogue: vi.fn(),
  getOrganizationEntitlements: vi.fn(),
}

vi.mock('@/lib/api', () => ({
  ApiClientError: class extends Error {},
  organizationsApi: {
    list: vi.fn().mockResolvedValue({
      activeOrganizationId: 'org-1',
      defaultOrganizationId: 'org-1',
      organizations: [
        {
          id: 'org-1',
          kind: 'BUSINESS_CORPORATE',
          legalName: 'AminaPay Ltd',
          tradingName: 'AminaPay',
          status: 'ACTIVE',
          verificationStatus: 'APPROVED',
        },
      ],
    }),
    switchActive: vi.fn(),
  },
  adminApi: {
    listOrganizations: vi.fn().mockResolvedValue([
      {
        id: 'org-1',
        legalName: 'AminaPay Ltd',
        tradingName: 'AminaPay',
        kind: 'BUSINESS_CORPORATE',
        status: 'ACTIVE',
      },
    ]),
  },
  developerApi: {
    getCatalogue: (...args: unknown[]) => mockDeveloperApi.getCatalogue(...args),
    getEntitlements: (...args: unknown[]) => mockDeveloperApi.getEntitlements(...args),
    listRequests: (...args: unknown[]) => mockDeveloperApi.listRequests(...args),
    listApiKeys: (...args: unknown[]) => mockDeveloperApi.listApiKeys(...args),
    submitAccessRequest: (...args: unknown[]) => mockDeveloperApi.submitAccessRequest(...args),
    createApiKey: (...args: unknown[]) => mockDeveloperApi.createApiKey(...args),
  },
  adminEntitlementsApi: {
    getOverview: (...args: unknown[]) => mockAdminEntitlementsApi.getOverview(...args),
    listAccessRequests: (...args: unknown[]) => mockAdminEntitlementsApi.listAccessRequests(...args),
    listCatalogue: (...args: unknown[]) => mockAdminEntitlementsApi.listCatalogue(...args),
    getOrganizationEntitlements: (...args: unknown[]) =>
      mockAdminEntitlementsApi.getOrganizationEntitlements(...args),
  },
}))

describe('Feature 05 — Developer Portal & Super Admin Service Access UI Tests', () => {
  it('registers Service Access and API Keys modules in AdminShell navigation with strict permissions', () => {
    const entitlementsNav = ADMIN_NAV.find((i) => i.href === '/admin/entitlements')
    const apiKeysNav = ADMIN_NAV.find((i) => i.href === '/admin/api-keys')

    expect(entitlementsNav?.permission).toBe('admin:entitlements:read')
    expect(apiKeysNav?.permission).toBe('admin:api_keys:read')
  })

  it('renders Customer Developer Portal with Request Access only (no self-approve button) and restricts key creation scopes to approved entitlements', async () => {
    const businessAuthState = {
      user: {
        id: 'biz-1',
        email: 'business.demo@nexcheck.ng',
        fullName: 'Amina Bello',
        role: 'BUSINESS_ADMIN',
        accountType: 'BUSINESS_CORPORATE',
        isInternalAdmin: false,
        onboardingCompleted: true,
        onboardingRoute: '/dashboard/business',
      },
      permissions: ['developer:portal:read', 'developer:api_keys:manage'],
      isLoading: false,
      logout: vi.fn(),
      restoreSession: vi.fn(),
    }
    mockUseAuth.mockReturnValue(businessAuthState)

    mockDeveloperApi.getCatalogue.mockResolvedValue({
      organization: {
        organizationId: 'org-1',
        organizationKind: 'BUSINESS_CORPORATE',
        organizationName: 'AminaPay',
        organizationStatus: 'ACTIVE',
        verificationStatus: 'APPROVED',
        membershipRole: 'OWNER',
      },
      summary: { totalServices: 2, availableServices: 1, activeEntitlements: 1, pendingRequests: 0 },
      services: [
        {
          id: 'svc-1',
          code: 'nin_verification',
          name: 'NIN Verification',
          description: 'Verify Nigerian NIN records.',
          category: 'IDENTITY_VERIFICATION',
          isImplemented: true,
          availabilityStatus: 'AVAILABLE',
          eligibleAccountTypes: ['BUSINESS_CORPORATE', 'BANKING_ENTERPRISE'],
          availableScopes: ['id:verify'],
          supportedEnvironments: ['SANDBOX', 'LIVE'],
          requiresAdminApproval: true,
          requiresKybApproved: false,
          isRestricted: true,
          defaultRateLimitPerMin: 120,
          documentationSlug: 'identity/nin',
          isEligibleForOrganization: true,
          canRequest: false,
          entitlement: {
            id: 'ent-1',
            status: 'ACTIVE',
            approvedScopes: ['id:verify'],
            approvedEnvironments: ['SANDBOX'],
            rateLimitPerMin: 120,
            approvedAt: null,
            activatedAt: null,
            suspendedAt: null,
            revokedAt: null,
            expiresAt: null,
            statusReason: null,
            adminNotes: null,
          },
          latestRequest: null,
        },
        {
          id: 'svc-2',
          code: 'bill_airtime',
          name: 'Bill Payments — Airtime',
          description: 'Restricted airtime vending service.',
          category: 'BILL_PAYMENTS',
          isImplemented: false,
          availabilityStatus: 'COMING_SOON',
          eligibleAccountTypes: ['BUSINESS_CORPORATE', 'BANKING_ENTERPRISE'],
          availableScopes: ['bills:airtime:purchase'],
          supportedEnvironments: ['SANDBOX', 'LIVE'],
          requiresAdminApproval: true,
          requiresKybApproved: true,
          isRestricted: true,
          defaultRateLimitPerMin: 60,
          documentationSlug: 'bills/airtime',
          isEligibleForOrganization: true,
          canRequest: true,
          entitlement: {
            id: null,
            status: 'NOT_REQUESTED',
            approvedScopes: [],
            approvedEnvironments: [],
            rateLimitPerMin: null,
            approvedAt: null,
            activatedAt: null,
            suspendedAt: null,
            revokedAt: null,
            expiresAt: null,
            statusReason: null,
            adminNotes: null,
          },
          latestRequest: null,
        },
      ],
    })

    mockDeveloperApi.getEntitlements.mockResolvedValue({
      organization: {
        organizationId: 'org-1',
        organizationKind: 'BUSINESS_CORPORATE',
        organizationName: 'AminaPay',
        organizationStatus: 'ACTIVE',
        verificationStatus: 'APPROVED',
        membershipRole: 'OWNER',
      },
      allowedScopesByEnvironment: { SANDBOX: ['id:verify'], LIVE: [] },
      approvedEnvironments: ['SANDBOX'],
      entitlements: [],
      history: [],
    })

    mockDeveloperApi.listRequests.mockResolvedValue({ requests: [] })
    mockDeveloperApi.listApiKeys.mockResolvedValue({ apiKeys: [] })

    render(<DeveloperPortalPage />)

    await waitFor(() => {
      expect(screen.getByText('Organization API Keys')).toBeInTheDocument()
    })

    // Open Create API Key modal -> only id:verify should be offered, NEVER bills:airtime:purchase
    fireEvent.click(screen.getByRole('button', { name: /Create API Key/i }))
    expect(screen.getByText('id:verify')).toBeInTheDocument()
    expect(screen.queryByText('bills:airtime:purchase')).not.toBeInTheDocument()

    // Close modal & switch to Service Catalogue -> Request Access exists, zero Approve/Activate buttons
    fireEvent.click(screen.getByRole('button', { name: /^Cancel$/i }))
    fireEvent.click(screen.getAllByRole('button', { name: /Service Catalogue/i })[0])

    await waitFor(() => {
      expect(screen.getByText('Bill Payments — Airtime')).toBeInTheDocument()
    })
    expect(screen.getByRole('button', { name: /^Request Access$/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Approve$/i })).not.toBeInTheDocument()
  })

  it('renders Super Admin Service Access approval controls for authorized admins', async () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 'admin-1',
        email: 'admin.demo@nexcheck.ng',
        fullName: 'Super Admin',
        role: 'SUPER_ADMIN',
        isInternalAdmin: true,
        twoFactorEnabled: true,
        onboardingRoute: '/admin',
      },
      permissions: [
        'admin:dashboard:read',
        'admin:entitlements:read',
        'admin:entitlements:approve',
        'admin:entitlements:manage',
        'admin:services:read',
        'admin:services:manage',
        'admin:api_keys:read',
      ],
      twoFactorVerified: true,
      isLoading: false,
      logout: vi.fn(),
    })

    mockAdminEntitlementsApi.getOverview.mockResolvedValue({
      metrics: {
        totalServices: 28,
        availableServices: 4,
        roadmapServices: 24,
        pendingRequests: 1,
        infoRequestedCount: 0,
        activeEntitlements: 0,
        suspendedEntitlements: 0,
        revokedEntitlements: 0,
        activeApiKeys: 0,
        suspendedApiKeys: 0,
        revokedApiKeys: 0,
      },
      pendingQueuePreview: [],
      recentHistory: [],
    })

    mockAdminEntitlementsApi.listAccessRequests.mockResolvedValue({
      requests: [
        {
          id: 'req-1',
          organizationId: 'org-1',
          serviceId: 'svc-1',
          requestedScopes: ['id:verify'],
          requestedEnvironments: ['SANDBOX'],
          businessJustification: 'Merchant KYC verification workflow.',
          expectedMonthlyVolume: '5,000/mo',
          useCaseSummary: 'KYC',
          status: 'PENDING_REVIEW',
          reviewNotes: null,
          rejectionReason: null,
          infoRequestedNote: null,
          createdAt: new Date().toISOString(),
          reviewedAt: null,
          organization: {
            id: 'org-1',
            legalName: 'AminaPay Ltd',
            tradingName: 'AminaPay',
            kind: 'BUSINESS_CORPORATE',
            verificationStatus: 'APPROVED',
          },
          service: {
            id: 'svc-1',
            code: 'nin_verification',
            name: 'NIN Verification',
            category: 'IDENTITY_VERIFICATION',
            availabilityStatus: 'AVAILABLE',
            isImplemented: true,
            availableScopes: ['id:verify'],
          },
        },
      ],
      pagination: { page: 1, limit: 50, total: 1, totalPages: 1 },
    })

    mockAdminEntitlementsApi.listCatalogue.mockResolvedValue({ services: [] })
    mockAdminEntitlementsApi.getOrganizationEntitlements.mockResolvedValue({
      organization: {
        id: 'org-1',
        legalName: 'AminaPay Ltd',
        tradingName: 'AminaPay',
        kind: 'BUSINESS_CORPORATE',
        status: 'ACTIVE',
        verificationStatus: 'APPROVED',
        officialEmail: 'ops@aminapay.ng',
      },
      entitlements: [],
      requests: [],
      apiKeys: [],
      history: [],
    })

    render(<AdminEntitlementsPage />)

    await waitFor(() => {
      expect(screen.getByText('NIN Verification')).toBeInTheDocument()
    })

    expect(screen.getByRole('button', { name: /^Approve$/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Reject$/i })).toBeInTheDocument()
  })
})
