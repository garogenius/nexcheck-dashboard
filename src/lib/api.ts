import type {
  AccessRequestStatus,
  AccountType,
  ActiveSessionItem,
  AdminAuditLogsData,
  AdminEntitlementsOverviewData,
  AdminMonitoringData,
  AdminOrgEntitlementRecord,
  AdminOverviewData,
  AdminServiceCatalogItem,
  AdminUserRow,
  ApiEnvironment,
  ApiKeyEventItem,
  ApiKeyStatus,
  ApiRequestLogItem,
  AuthSessionData,
  AuthorizedRepresentative,
  BusinessDashboardData,
  ComplianceDocumentType,
  CustomerWalletData,
  DateRangeKey,
  DeveloperCatalogueResponse,
  DeveloperEntitlementsResponse,
  DeveloperOrgContextSummary,
  EnterpriseDashboardData,
  EntitlementAuditHistoryItem,
  IdentityVerificationCheckItem,
  IndividualDashboardData,
  IndividualProfileData,
  InternalAdminRole,
  KybDocumentMetadata,
  LoginPayload,
  LoginResponseData,
  NotificationItem,
  OnboardingProgressData,
  OrganizationDocumentItem,
  OrganizationMemberData,
  OrganizationProfileData,
  OrganizationRole,
  PlatformIncidentItem,
  PlatformSettingItem,
  ProofOfAddressType,
  RegisterPayload,
  RolePermissionMatrixData,
  SafeApiKeyItem,
  SelectAccountTypePayload,
  ServiceAccessRequestItem,
  ServiceAvailabilityStatus,
  ServiceCategory,
  TwoFactorSetupData,
  UploadedOnboardingDocumentRef,
  UserPreferenceData,
  UserProfile,
  VerificationRecordItem,
} from './types'

const API_BASE =
  (process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000/api/v1').replace(/\/$/, '')

const ACCESS_STORAGE_KEY = 'nexcheck_access_token'
const REFRESH_STORAGE_KEY = 'nexcheck_refresh_token'

let inMemoryAccessToken: string | null = null
let inMemoryRefreshToken: string | null = null
let pendingRefreshPromise: Promise<AuthSessionData | null> | null = null

function readStoredValue(key: string): string | null {
  if (typeof window === 'undefined') return null
  try {
    return window.sessionStorage.getItem(key) || window.localStorage.getItem(key) || null
  } catch {
    return null
  }
}

function writeStoredValue(key: string, value: string | null, persistent: boolean): void {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.removeItem(key)
    window.localStorage.removeItem(key)
    if (value) {
      if (persistent) {
        window.localStorage.setItem(key, value)
      } else {
        window.sessionStorage.setItem(key, value)
      }
    }
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function setAccessToken(token: string | null, persistent?: boolean): void {
  inMemoryAccessToken = token
  if (typeof window === 'undefined') return
  const usePersistent =
    persistent !== undefined
      ? persistent
      : Boolean(window.localStorage.getItem(REFRESH_STORAGE_KEY))
  writeStoredValue(ACCESS_STORAGE_KEY, token, usePersistent)
}

export function setSessionTokens(params: {
  accessToken: string | null
  refreshToken?: string | null
  rememberMe?: boolean
}): void {
  const persistent =
    params.rememberMe !== undefined
      ? params.rememberMe
      : typeof window !== 'undefined' && Boolean(window.localStorage.getItem(REFRESH_STORAGE_KEY))
  inMemoryAccessToken = params.accessToken
  writeStoredValue(ACCESS_STORAGE_KEY, params.accessToken, persistent)
  if (params.refreshToken !== undefined) {
    inMemoryRefreshToken = params.refreshToken
    writeStoredValue(REFRESH_STORAGE_KEY, params.refreshToken, persistent)
  }
}

export function clearSessionTokens(): void {
  inMemoryAccessToken = null
  inMemoryRefreshToken = null
  writeStoredValue(ACCESS_STORAGE_KEY, null, false)
  writeStoredValue(REFRESH_STORAGE_KEY, null, false)
}

export function getAccessToken(): string | null {
  if (!inMemoryAccessToken) {
    inMemoryAccessToken = readStoredValue(ACCESS_STORAGE_KEY)
  }
  return inMemoryAccessToken
}

export function getRefreshToken(): string | null {
  if (!inMemoryRefreshToken) {
    inMemoryRefreshToken = readStoredValue(REFRESH_STORAGE_KEY)
  }
  return inMemoryRefreshToken
}

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null
  const match = document.cookie
    .split('; ')
    .find((part) => part.startsWith(`${name}=`))
  if (!match) return null
  return decodeURIComponent(match.slice(name.length + 1))
}

export class ApiClientError extends Error {
  public readonly status: number
  public readonly code: string
  public readonly fields?: Record<string, string>

  constructor(
    status: number,
    code: string,
    message: string,
    fields?: Record<string, string>
  ) {
    super(message)
    this.name = 'ApiClientError'
    this.status = status
    this.code = code
    this.fields = fields
  }
}

interface ApiEnvelope<T> {
  success: boolean
  message?: string
  data?: T
  error?: {
    code?: string
    message?: string
    details?: {
      fields?: Record<string, string>
    }
  }
}

async function rawRequest<T>(
  path: string,
  options: {
    method?: string
    body?: unknown
    retryOnExpire?: boolean
    headers?: Record<string, string>
  } = {}
): Promise<ApiEnvelope<T>> {
  const method = options.method ?? 'GET'
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.headers ?? {}),
  }

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  const activeAccessToken = getAccessToken()
  if (activeAccessToken) {
    headers.Authorization = `Bearer ${activeAccessToken}`
  }

  if (method !== 'GET' && method !== 'HEAD') {
    const csrf = readCookie('nexcheck_csrf_token')
    if (csrf) {
      headers['X-CSRF-Token'] = csrf
    }
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    credentials: 'include',
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  })

  let json: ApiEnvelope<T> | null = null
  try {
    json = (await response.json()) as ApiEnvelope<T>
  } catch {
    json = null
  }

  if (!response.ok) {
    const code = json?.error?.code ?? 'REQUEST_FAILED'
    if (
      response.status === 401 &&
      options.retryOnExpire !== false &&
      path !== '/auth/refresh' &&
      path !== '/auth/login' &&
      (code === 'TOKEN_EXPIRED' || code === 'UNAUTHORIZED')
    ) {
      const refreshed = await refreshSessionOnce()
      if (refreshed) {
        return rawRequest<T>(path, { ...options, retryOnExpire: false })
      }
    }

    throw new ApiClientError(
      response.status,
      code,
      json?.error?.message ?? 'Request failed. Please try again.',
      json?.error?.details?.fields
    )
  }

  if (!json) {
    throw new ApiClientError(response.status, 'INVALID_RESPONSE', 'Unexpected server response.')
  }

  return json
}

async function refreshSessionOnce(): Promise<AuthSessionData | null> {
  if (!pendingRefreshPromise) {
    pendingRefreshPromise = (async () => {
      try {
        const storedRefresh = getRefreshToken()
        const res = await rawRequest<AuthSessionData>('/auth/refresh', {
          method: 'POST',
          body: storedRefresh ? { refreshToken: storedRefresh } : {},
          retryOnExpire: false,
        })
        if (res.data?.accessToken) {
          setSessionTokens({
            accessToken: res.data.accessToken,
            refreshToken: res.data.refreshToken ?? storedRefresh,
            rememberMe: res.data.rememberMe,
          })
          return res.data
        }
        return null
      } catch {
        clearSessionTokens()
        return null
      } finally {
        pendingRefreshPromise = null
      }
    })()
  }
  return pendingRefreshPromise
}

export const authApi = {
  async register(payload: RegisterPayload) {
    const res = await rawRequest<{
      user: UserProfile
      requiresEmailVerification: boolean
      twoFactorRequired: boolean
      onboardingRoute: string
    }>('/auth/register', { method: 'POST', body: payload, retryOnExpire: false })
    return res.data!
  },

  async login(payload: LoginPayload): Promise<LoginResponseData> {
    const res = await rawRequest<LoginResponseData>('/auth/login', {
      method: 'POST',
      body: payload,
      retryOnExpire: false,
    })
    const data = res.data!
    if (!data.requiresTwoFactor && data.accessToken) {
      setSessionTokens({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        rememberMe: Boolean(payload.rememberMe ?? data.rememberMe),
      })
    }
    return data
  },

  async logout(allDevices = false) {
    const storedRefresh = getRefreshToken()
    try {
      await rawRequest('/auth/logout', {
        method: 'POST',
        body: {
          allDevices,
          ...(storedRefresh ? { refreshToken: storedRefresh } : {}),
        },
        retryOnExpire: false,
      })
    } finally {
      clearSessionTokens()
    }
  },

  async refresh(): Promise<AuthSessionData | null> {
    return refreshSessionOnce()
  },

  async me() {
    const res = await rawRequest<{
      user: UserProfile
      sessionId: string
      twoFactorVerified: boolean
      permissions: string[]
      onboardingRoute: string
    }>('/auth/me', { method: 'GET' })
    return res.data!
  },

  async forgotPassword(email: string) {
    const res = await rawRequest<{ requested: boolean; message: string }>(
      '/auth/forgot-password',
      { method: 'POST', body: { email }, retryOnExpire: false }
    )
    return res.data!
  },

  async resetPassword(payload: { token: string; password: string; confirmPassword: string }) {
    const res = await rawRequest<{ reset: boolean; message?: string }>('/auth/reset-password', {
      method: 'POST',
      body: payload,
      retryOnExpire: false,
    })
    return {
      reset: Boolean(res.data?.reset),
      message: res.message ?? res.data?.message ?? 'Your password has been updated.',
    }
  },

  async verifyEmail(token: string) {
    const res = await rawRequest<{
      verified: boolean
      user: UserProfile
      twoFactorRequired: boolean
      onboardingRoute: string
    }>('/auth/verify-email', { method: 'POST', body: { token }, retryOnExpire: false })
    return res.data!
  },

  async resendVerification(email: string) {
    const res = await rawRequest<{ sent: boolean; message: string }>(
      '/auth/resend-verification',
      { method: 'POST', body: { email }, retryOnExpire: false }
    )
    return res.data!
  },

  async setupTwoFactor(twoFactorToken?: string) {
    const res = await rawRequest<TwoFactorSetupData>('/auth/2fa/setup', {
      method: 'POST',
      body: twoFactorToken ? { twoFactorToken } : {},
      retryOnExpire: !twoFactorToken,
    })
    return res.data!
  },

  async verifyTwoFactor(payload: { code: string; twoFactorToken?: string }) {
    const res = await rawRequest<
      | AuthSessionData
      | { twoFactorEnabled?: boolean; verified?: boolean; backupCodes?: string[]; user: UserProfile }
    >('/auth/2fa/verify', {
      method: 'POST',
      body: payload,
      retryOnExpire: !payload.twoFactorToken,
    })
    const data = res.data!
    if ('accessToken' in data && data.accessToken) {
      setSessionTokens({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        rememberMe: data.rememberMe,
      })
    }
    return data
  },

  async disableTwoFactor(payload: { password: string; code: string }) {
    const res = await rawRequest<{ twoFactorEnabled: boolean; user: UserProfile }>(
      '/auth/2fa/disable',
      { method: 'POST', body: payload }
    )
    return res.data!
  },

  async selectAccountType(payload: SelectAccountTypePayload): Promise<LoginResponseData> {
    const res = await rawRequest<LoginResponseData>('/auth/onboarding/account-type', {
      method: 'POST',
      body: payload,
    })
    const data = res.data!
    if (!data.requiresTwoFactor && data.accessToken) {
      setSessionTokens({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        rememberMe: data.rememberMe,
      })
    }
    return data
  },

  async checkOnboardingAccess(segment: 'individual' | 'business' | 'enterprise') {
    const res = await rawRequest<{
      allowed: boolean
      accountType: string
      role: string
      onboardingStep: string
    }>(`/auth/onboarding/${segment}`, { method: 'GET' })
    return res.data!
  },
}

// --- Feature 02 API Clients ---

export const profileApi = {
  async getCurrentProfile() {
    const res = await rawRequest<{
      user: UserProfile
      individualProfile: IndividualProfileData
      activeOrganization: {
        id: string
        kind: string
        legalName: string
        tradingName: string | null
        status: string
        verificationStatus: string
        logoUrl: string | null
        membershipRole: OrganizationRole
        isDefault: boolean
      } | null
      organizationsCount: number
    }>('/profile/me', { method: 'GET' })
    return res.data!
  },

  async getIndividualProfile() {
    const res = await rawRequest<IndividualProfileData>('/profile/individual', { method: 'GET' })
    return res.data!
  },

  async updateIndividualProfile(payload: {
    fullName?: string
    phoneNumber?: string
    profilePictureUrl?: string | null
    country?: string | null
    state?: string | null
    city?: string | null
    residentialAddress?: string | null
    proofOfAddressType?: ProofOfAddressType | null
    proofOfAddressUrl?: string | null
    proofOfAddressMeterNumber?: string | null
    dateOfBirth?: string | null
    gender?: 'MALE' | 'FEMALE' | 'NON_BINARY' | 'PREFER_NOT_TO_SAY' | null
  }) {
    const res = await rawRequest<IndividualProfileData>('/profile/individual', {
      method: 'PUT',
      body: payload,
    })
    return res.data!
  },
}

export const onboardingApi = {
  async getProgress() {
    const res = await rawRequest<OnboardingProgressData>('/onboarding/progress', { method: 'GET' })
    return res.data!
  },

  async saveProgress(payload: {
    currentStep: number
    completedSteps: number[]
    draftData: Record<string, unknown>
  }) {
    const res = await rawRequest<OnboardingProgressData>('/onboarding/progress', {
      method: 'PUT',
      body: payload,
    })
    return res.data!
  },

  async complete() {
    const res = await rawRequest<{
      user: UserProfile
      onboardingStatus: string
      completedAt: string
      nextRoute: string
      wallet?: CustomerWalletData | null
    }>('/onboarding/complete', { method: 'POST', body: {} })
    return res.data!
  },
}

export interface CreateBusinessOrgPayload {
  kind: 'BUSINESS_CORPORATE'
  legalName: string
  tradingName?: string | null
  businessType: string
  industry: string
  countryOfRegistration: string
  state?: string | null
  registrationNumber: string
  tinNumber?: string | null
  officialEmail: string
  officialPhone: string
  website?: string | null
  registeredAddress: string
  operationalAddress?: string | null
  proofOfAddressType?: ProofOfAddressType | null
  proofOfAddressUrl?: string | null
  proofOfAddressMeterNumber?: string | null
  logoUrl?: string | null
  description?: string | null
  authorizedRepresentative: AuthorizedRepresentative
  kybDocumentsMetadata?: KybDocumentMetadata[]
  uploadedDocuments?: UploadedOnboardingDocumentRef[]
  submitForReview?: boolean
}

export interface CreateEnterpriseOrgPayload {
  kind: 'BANKING_ENTERPRISE'
  legalName: string
  tradingName?: string | null
  institutionType: string
  industry?: string | null
  countryOfRegistration: string
  state?: string | null
  registrationNumber: string
  tinNumber?: string | null
  regulatoryAuthority?: string | null
  licenseNumber?: string | null
  regulatoryIdentifier?: string | null
  officialEmail: string
  officialPhone: string
  website?: string | null
  registeredAddress: string
  operationalAddress?: string | null
  proofOfAddressType?: ProofOfAddressType | null
  proofOfAddressUrl?: string | null
  proofOfAddressMeterNumber?: string | null
  logoUrl?: string | null
  description?: string | null
  authorizedRepresentatives: AuthorizedRepresentative[]
  complianceContactName: string
  complianceContactEmail: string
  complianceContactPhone: string
  technicalContactName: string
  technicalContactEmail: string
  technicalContactPhone: string
  kybDocumentsMetadata?: KybDocumentMetadata[]
  uploadedDocuments?: UploadedOnboardingDocumentRef[]
  submitForReview?: boolean
}

export const organizationsApi = {
  async list(includeArchived = false) {
    const query = includeArchived ? '?includeArchived=true' : ''
    const res = await rawRequest<{
      activeOrganizationId: string | null
      defaultOrganizationId: string | null
      organizations: OrganizationProfileData[]
    }>(`/organizations${query}`, { method: 'GET' })
    return res.data!
  },

  async create(payload: CreateBusinessOrgPayload | CreateEnterpriseOrgPayload) {
    const res = await rawRequest<OrganizationProfileData>('/organizations', {
      method: 'POST',
      body: payload,
    })
    return res.data!
  },

  async getById(id: string) {
    const res = await rawRequest<OrganizationProfileData>(`/organizations/${id}`, {
      method: 'GET',
    })
    return res.data!
  },

  async update(id: string, payload: Record<string, unknown>) {
    const res = await rawRequest<OrganizationProfileData>(`/organizations/${id}`, {
      method: 'PATCH',
      body: payload,
    })
    return res.data!
  },

  async switchActive(organizationId: string) {
    const res = await rawRequest<{
      activeOrganizationId: string
      organization: OrganizationProfileData
    }>('/organizations/switch', { method: 'POST', body: { organizationId } })
    return res.data!
  },

  async setDefault(id: string) {
    const res = await rawRequest<{
      defaultOrganizationId: string
      activeOrganizationId: string
      organization: OrganizationProfileData
    }>(`/organizations/${id}/default`, { method: 'POST', body: {} })
    return res.data!
  },

  async archive(id: string) {
    const res = await rawRequest<OrganizationProfileData>(`/organizations/${id}/archive`, {
      method: 'POST',
      body: {},
    })
    return res.data!
  },

  async listMembers(organizationId: string) {
    const res = await rawRequest<OrganizationMemberData[]>(
      `/organizations/${organizationId}/members`,
      { method: 'GET' }
    )
    return res.data!
  },

  async addMember(organizationId: string, payload: { email: string; role: OrganizationRole }) {
    const res = await rawRequest<OrganizationMemberData>(
      `/organizations/${organizationId}/members`,
      { method: 'POST', body: payload }
    )
    return res.data!
  },

  async updateMemberRole(organizationId: string, memberId: string, role: OrganizationRole) {
    const res = await rawRequest<OrganizationMemberData>(
      `/organizations/${organizationId}/members/${memberId}`,
      { method: 'PATCH', body: { role } }
    )
    return res.data!
  },

  async removeMember(organizationId: string, memberId: string) {
    const res = await rawRequest<{ removed: boolean; memberId: string }>(
      `/organizations/${organizationId}/members/${memberId}`,
      { method: 'DELETE' }
    )
    return res.data!
  },

  async listDocuments(organizationId: string) {
    const res = await rawRequest<OrganizationDocumentItem[]>(
      `/organizations/${organizationId}/documents`,
      { method: 'GET' }
    )
    return res.data!
  },
}

export const adminApi = {
  async getOverview() {
    const res = await rawRequest<AdminOverviewData>('/admin/overview', { method: 'GET' })
    return res.data!
  },

  async listUsers(params?: { search?: string; accountType?: string; status?: string }) {
    const qs = new URLSearchParams()
    if (params?.search) qs.set('search', params.search)
    if (params?.accountType) qs.set('accountType', params.accountType)
    if (params?.status) qs.set('status', params.status)
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    const res = await rawRequest<AdminUserRow[]>(`/admin/users${suffix}`, { method: 'GET' })
    return res.data!
  },

  async updateUserStatus(userId: string, payload: { accountStatus: 'ACTIVE' | 'SUSPENDED'; reason: string }) {
    const res = await rawRequest<UserProfile>(`/admin/users/${userId}/status`, {
      method: 'PATCH',
      body: payload,
    })
    return res.data!
  },

  async reviewUserKyc(
    userId: string,
    payload: { kycStatus: 'IN_REVIEW' | 'APPROVED' | 'REJECTED'; reviewNotes: string }
  ) {
    const res = await rawRequest<UserProfile>(`/admin/users/${userId}/kyc`, {
      method: 'PATCH',
      body: payload,
    })
    return res.data!
  },

  async listOrganizations(params?: {
    search?: string
    kind?: string
    status?: string
    verificationStatus?: string
  }) {
    const qs = new URLSearchParams()
    if (params?.search) qs.set('search', params.search)
    if (params?.kind) qs.set('kind', params.kind)
    if (params?.status) qs.set('status', params.status)
    if (params?.verificationStatus) qs.set('verificationStatus', params.verificationStatus)
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    const res = await rawRequest<OrganizationProfileData[]>(`/admin/organizations${suffix}`, {
      method: 'GET',
    })
    return res.data!
  },

  async getOrganizationDetail(orgId: string) {
    const res = await rawRequest<OrganizationProfileData>(`/admin/organizations/${orgId}`, {
      method: 'GET',
    })
    return res.data!
  },

  async reviewOrganization(
    orgId: string,
    payload: {
      verificationStatus: 'IN_REVIEW' | 'APPROVED' | 'REJECTED'
      reviewNotes: string
      approveOwnerKyc?: boolean
    }
  ) {
    const res = await rawRequest<OrganizationProfileData>(`/admin/organizations/${orgId}/review`, {
      method: 'PATCH',
      body: payload,
    })
    return res.data!
  },

  async updateOrganizationStatus(
    orgId: string,
    payload: { status: 'ACTIVE' | 'SUSPENDED' | 'ARCHIVED'; reason: string }
  ) {
    const res = await rawRequest<OrganizationProfileData>(`/admin/organizations/${orgId}/status`, {
      method: 'PATCH',
      body: payload,
    })
    return res.data!
  },

  async listAdministrators() {
    const res = await rawRequest<Array<UserProfile & { lastLoginAt: string | null }>>(
      '/admin/administrators',
      { method: 'GET' }
    )
    return res.data!
  },

  async provisionAdministrator(payload: {
    fullName: string
    email: string
    phoneNumber: string
    password: string
    role: InternalAdminRole
  }) {
    const res = await rawRequest<UserProfile>('/admin/administrators', {
      method: 'POST',
      body: payload,
    })
    return res.data!
  },

  async updateAdministratorRole(
    adminId: string,
    payload: { role: InternalAdminRole; reason: string }
  ) {
    const res = await rawRequest<UserProfile>(`/admin/administrators/${adminId}/role`, {
      method: 'PATCH',
      body: payload,
    })
    return res.data!
  },

  async getRoles() {
    const res = await rawRequest<RolePermissionMatrixData>('/admin/roles', { method: 'GET' })
    return res.data!
  },

  async getAuditLogs(limit = 50) {
    const res = await rawRequest<AdminAuditLogsData>(`/admin/audit-logs?limit=${limit}`, {
      method: 'GET',
    })
    return res.data!
  },

  async getSettings() {
    const res = await rawRequest<PlatformSettingItem[]>('/admin/settings', { method: 'GET' })
    return res.data!
  },

  async updateSetting(payload: { key: string; value: unknown; description?: string }) {
    const res = await rawRequest<PlatformSettingItem>('/admin/settings', {
      method: 'PATCH',
      body: payload,
    })
    return res.data!
  },

  async getUserDetail(userId: string) {
    const res = await rawRequest<
      UserProfile & {
        lastLoginAt: string | null
        individualProfile: {
          country: string | null
          state: string | null
          city: string | null
          completionPercentage: number
          isComplete: boolean
        } | null
        memberships: Array<{
          id: string
          role: OrganizationRole
          status: string
          organization: {
            id: string
            legalName: string
            kind: string
            status: string
            verificationStatus: string
          }
        }>
        recentActivity: Array<{
          id: string
          action: string
          severity: string
          outcome: string
          ipAddress: string | null
          reason: string | null
          createdAt: string
        }>
      }
    >(`/admin/users/${userId}`, { method: 'GET' })
    return res.data!
  },

  async getMonitoring(range: DateRangeKey = '30d') {
    const res = await rawRequest<AdminMonitoringData>(`/admin/monitoring?range=${range}`, {
      method: 'GET',
    })
    return res.data!
  },

  async listIncidents() {
    const res = await rawRequest<PlatformIncidentItem[]>('/admin/incidents', { method: 'GET' })
    return res.data!
  },

  async createIncident(payload: {
    title: string
    service: string
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
    summary: string
  }) {
    const res = await rawRequest<PlatformIncidentItem>('/admin/incidents', {
      method: 'POST',
      body: payload,
    })
    return res.data!
  },

  async updateIncident(
    incidentId: string,
    payload: {
      status: 'INVESTIGATING' | 'IDENTIFIED' | 'MONITORING' | 'RESOLVED'
      summary?: string
    }
  ) {
    const res = await rawRequest<PlatformIncidentItem>(`/admin/incidents/${incidentId}`, {
      method: 'PATCH',
      body: payload,
    })
    return res.data!
  },

  async reviewDocument(
    docId: string,
    payload: { reviewStatus: 'APPROVED' | 'REJECTED'; reviewNotes: string }
  ) {
    const res = await rawRequest<OrganizationDocumentItem>(`/admin/documents/${docId}/review`, {
      method: 'PATCH',
      body: payload,
    })
    return res.data!
  },
}

// --- Feature 03, Compliance Storage, Wallet & Identity Verification API Clients ---

export const uploadsApi = {
  async uploadImage(payload: {
    purpose: 'PROFILE_PICTURE' | 'ORGANIZATION_LOGO'
    filename: string
    mimeType: 'image/png' | 'image/jpeg' | 'image/webp'
    dataBase64: string
  }) {
    const res = await rawRequest<{
      id: string
      url: string
      path: string
      filename: string
      mimeType: string
      sizeBytes: number
      createdAt: string
    }>('/uploads/image', { method: 'POST', body: payload })
    return res.data!
  },

  async uploadOnboardingDocument(payload: {
    documentType: ComplianceDocumentType
    documentTitle?: string
    filename: string
    mimeType: 'application/pdf' | 'image/png' | 'image/jpeg' | 'image/webp'
    dataBase64: string
  }) {
    const res = await rawRequest<{
      mediaId: string
      documentType: ComplianceDocumentType
      documentTitle: string
      fileUrl: string
      filename: string
      mimeType: string
      sizeBytes: number
      createdAt: string
    }>('/uploads/onboarding-document', { method: 'POST', body: payload })
    return res.data!
  },

  async uploadDocument(payload: {
    organizationId: string
    documentType: ComplianceDocumentType
    documentTitle: string
    documentNumber?: string | null
    filename: string
    mimeType: 'application/pdf' | 'image/png' | 'image/jpeg' | 'image/webp'
    dataBase64: string
  }) {
    const res = await rawRequest<OrganizationDocumentItem>('/uploads/document', {
      method: 'POST',
      body: payload,
    })
    return res.data!
  },
}

export const walletApi = {
  async getMyWallet() {
    const res = await rawRequest<CustomerWalletData | null>('/wallet', { method: 'GET' })
    return res.data ?? null
  },

  async provisionWallet() {
    const res = await rawRequest<CustomerWalletData>('/wallet/provision', {
      method: 'POST',
      body: {},
    })
    return res.data!
  },
}

export const verificationsApi = {
  async getStatus() {
    const res = await rawRequest<{
      service: string
      configured: boolean
      supportedChecks: string[]
    }>('/verifications/status', { method: 'GET' })
    return res.data!
  },

  async listChecks(organizationId?: string | null) {
    const query = organizationId ? `?organizationId=${encodeURIComponent(organizationId)}` : ''
    const res = await rawRequest<IdentityVerificationCheckItem[]>(
      `/verifications/checks${query}`,
      { method: 'GET' }
    )
    return res.data!
  },

  async verifyNin(payload: {
    nin: string
    subjectRole?: 'INDIVIDUAL' | 'DIRECTOR' | 'AUTHORIZED_REP'
    subjectName?: string
    organizationId?: string | null
    consentCaptured: true
  }) {
    const res = await rawRequest<IdentityVerificationCheckItem>('/verifications/nin', {
      method: 'POST',
      body: payload,
    })
    return res.data!
  },

  async verifyBvn(payload: {
    bvn: string
    subjectRole?: 'INDIVIDUAL' | 'DIRECTOR' | 'AUTHORIZED_REP'
    subjectName?: string
    organizationId?: string | null
    consentCaptured: true
  }) {
    const res = await rawRequest<IdentityVerificationCheckItem>('/verifications/bvn', {
      method: 'POST',
      body: payload,
    })
    return res.data!
  },

  async verifyAddress(
    payload:
      | {
          mode: 'LIVE_METER'
          discoCode: string
          meterNumber: string
          address: string
          subjectRole?: 'INDIVIDUAL' | 'DIRECTOR' | 'AUTHORIZED_REP'
          subjectName?: string
          organizationId?: string | null
          consentCaptured: true
        }
      | {
          mode: 'MANUAL_FIELD'
          serviceType:
            | 'ADDRESS_RESIDENTIAL_VERIFICATION'
            | 'ADDRESS_BUSINESS_VERIFICATION'
            | 'ADDRESS_OFFICE_VERIFICATION'
          houseNumber: string
          streetName: string
          landmark?: string
          area: string
          city: string
          lga: string
          state: string
          country?: string
          phoneNumber?: string
          subjectRole?: 'INDIVIDUAL' | 'DIRECTOR' | 'AUTHORIZED_REP'
          subjectName?: string
          organizationId?: string | null
          consentCaptured: true
        }
  ) {
    const res = await rawRequest<IdentityVerificationCheckItem>('/verifications/address', {
      method: 'POST',
      body: payload,
    })
    return res.data!
  },
}

export const accountApi = {
  async listNotifications(params?: { page?: number; limit?: number; unreadOnly?: boolean; organizationId?: string }) {
    const qs = new URLSearchParams()
    if (params?.page) qs.set('page', String(params.page))
    if (params?.limit) qs.set('limit', String(params.limit))
    if (params?.unreadOnly) qs.set('unreadOnly', 'true')
    if (params?.organizationId) qs.set('organizationId', params.organizationId)
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    const res = await rawRequest<{
      items: NotificationItem[]
      unreadCount: number
      pagination: { page: number; limit: number; total: number; totalPages: number }
    }>(`/account/notifications${suffix}`, { method: 'GET' })
    return res.data!
  },

  async markNotificationRead(id: string) {
    const res = await rawRequest<NotificationItem>(`/account/notifications/${id}/read`, {
      method: 'PATCH',
      body: {},
    })
    return res.data!
  },

  async markAllNotificationsRead() {
    const res = await rawRequest<{ markedRead: number }>('/account/notifications/read-all', {
      method: 'POST',
      body: {},
    })
    return res.data!
  },

  async getPreferences() {
    const res = await rawRequest<UserPreferenceData>('/account/preferences', { method: 'GET' })
    return res.data!
  },

  async updatePreferences(payload: Partial<Omit<UserPreferenceData, 'consentUpdatedAt' | 'updatedAt'>>) {
    const res = await rawRequest<UserPreferenceData>('/account/preferences', {
      method: 'PUT',
      body: payload,
    })
    return res.data!
  },

  async listSessions() {
    const res = await rawRequest<ActiveSessionItem[]>('/account/sessions', { method: 'GET' })
    return res.data!
  },

  async revokeSession(sessionId: string) {
    const res = await rawRequest<{ revokedSessionId: string }>(`/account/sessions/${sessionId}`, {
      method: 'DELETE',
    })
    return res.data!
  },

  async changePassword(payload: {
    currentPassword: string
    newPassword: string
    confirmPassword: string
  }) {
    const res = await rawRequest<{ changed: boolean }>('/account/change-password', {
      method: 'POST',
      body: payload,
    })
    return res.data!
  },
}

export const dashboardsApi = {
  async getIndividualOverview(range: DateRangeKey = '30d') {
    const res = await rawRequest<IndividualDashboardData>(
      `/dashboards/individual/overview?range=${range}`,
      { method: 'GET' }
    )
    return res.data!
  },

  async listIndividualVerifications(params?: {
    page?: number
    limit?: number
    status?: string
    category?: string
    search?: string
  }) {
    const qs = new URLSearchParams()
    if (params?.page) qs.set('page', String(params.page))
    if (params?.limit) qs.set('limit', String(params.limit))
    if (params?.status) qs.set('status', params.status)
    if (params?.category) qs.set('category', params.category)
    if (params?.search) qs.set('search', params.search)
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    const res = await rawRequest<{
      items: VerificationRecordItem[]
      pagination: { page: number; limit: number; total: number; totalPages: number }
    }>(`/dashboards/individual/verifications${suffix}`, { method: 'GET' })
    return res.data!
  },

  async listIndividualActivity(params?: { page?: number; limit?: number; search?: string }) {
    const qs = new URLSearchParams()
    if (params?.page) qs.set('page', String(params.page))
    if (params?.limit) qs.set('limit', String(params.limit))
    if (params?.search) qs.set('search', params.search)
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    const res = await rawRequest<{
      items: Array<{
        id: string
        action: string
        severity: string
        outcome: string
        ipAddress: string | null
        userAgent: string | null
        reason: string | null
        createdAt: string
      }>
      pagination: { page: number; limit: number; total: number; totalPages: number }
    }>(`/dashboards/individual/activity${suffix}`, { method: 'GET' })
    return res.data!
  },

  async getBusinessOverview(params?: {
    organizationId?: string
    environment?: ApiEnvironment
    range?: DateRangeKey
  }) {
    const qs = new URLSearchParams()
    if (params?.organizationId) qs.set('organizationId', params.organizationId)
    if (params?.environment) qs.set('environment', params.environment)
    if (params?.range) qs.set('range', params.range)
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    const res = await rawRequest<BusinessDashboardData>(`/dashboards/business/overview${suffix}`, {
      method: 'GET',
      ...(params?.organizationId ? { headers: { 'X-Organization-Id': params.organizationId } } : {}),
    })
    return res.data!
  },

  async listBusinessActivity(params?: {
    organizationId?: string
    environment?: ApiEnvironment
    page?: number
    limit?: number
    service?: string
  }) {
    const qs = new URLSearchParams()
    if (params?.organizationId) qs.set('organizationId', params.organizationId)
    if (params?.environment) qs.set('environment', params.environment)
    if (params?.page) qs.set('page', String(params.page))
    if (params?.limit) qs.set('limit', String(params.limit))
    if (params?.service) qs.set('service', params.service)
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    const res = await rawRequest<{
      items: ApiRequestLogItem[]
      pagination: { page: number; limit: number; total: number; totalPages: number }
    }>(`/dashboards/business/activity${suffix}`, {
      method: 'GET',
      ...(params?.organizationId ? { headers: { 'X-Organization-Id': params.organizationId } } : {}),
    })
    return res.data!
  },

  async getEnterpriseOverview(params?: {
    organizationId?: string
    environment?: ApiEnvironment
    range?: DateRangeKey
  }) {
    const qs = new URLSearchParams()
    if (params?.organizationId) qs.set('organizationId', params.organizationId)
    if (params?.environment) qs.set('environment', params.environment)
    if (params?.range) qs.set('range', params.range)
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    const res = await rawRequest<EnterpriseDashboardData>(
      `/dashboards/enterprise/overview${suffix}`,
      {
        method: 'GET',
        ...(params?.organizationId
          ? { headers: { 'X-Organization-Id': params.organizationId } }
          : {}),
      }
    )
    return res.data!
  },

  async listEnterpriseAudit(params?: { organizationId?: string; page?: number; limit?: number }) {
    const qs = new URLSearchParams()
    if (params?.organizationId) qs.set('organizationId', params.organizationId)
    if (params?.page) qs.set('page', String(params.page))
    if (params?.limit) qs.set('limit', String(params.limit))
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    const res = await rawRequest<{
      items: Array<{
        id: string
        action: string
        severity: string
        outcome: string
        email: string | null
        ipAddress: string | null
        reason: string | null
        createdAt: string
      }>
      pagination: { page: number; limit: number; total: number; totalPages: number }
    }>(`/dashboards/enterprise/audit${suffix}`, {
      method: 'GET',
      ...(params?.organizationId ? { headers: { 'X-Organization-Id': params.organizationId } } : {}),
    })
    return res.data!
  },
}

// --- Feature 05: Customer Developer Portal & API Credentials API ---

export const developerApi = {
  async getCatalogue(organizationId?: string) {
    const res = await rawRequest<DeveloperCatalogueResponse>('/developer/catalogue', {
      method: 'GET',
      ...(organizationId ? { headers: { 'X-Organization-Id': organizationId } } : {}),
    })
    return res.data!
  },

  async getEntitlements(organizationId?: string) {
    const res = await rawRequest<DeveloperEntitlementsResponse>('/developer/entitlements', {
      method: 'GET',
      ...(organizationId ? { headers: { 'X-Organization-Id': organizationId } } : {}),
    })
    return res.data!
  },

  async listRequests(organizationId?: string) {
    const res = await rawRequest<{
      organization: DeveloperOrgContextSummary
      requests: ServiceAccessRequestItem[]
    }>('/developer/requests', {
      method: 'GET',
      ...(organizationId ? { headers: { 'X-Organization-Id': organizationId } } : {}),
    })
    return res.data!
  },

  async submitAccessRequest(
    payload: {
      serviceCode: string
      requestedScopes?: string[]
      requestedEnvironments?: ApiEnvironment[]
      businessJustification: string
      expectedMonthlyVolume?: string
      useCaseSummary?: string
    },
    organizationId?: string
  ) {
    const res = await rawRequest<{
      accessRequest: ServiceAccessRequestItem
    }>('/developer/requests', {
      method: 'POST',
      body: payload,
      ...(organizationId ? { headers: { 'X-Organization-Id': organizationId } } : {}),
    })
    return res.data!
  },

  async listApiKeys(params?: {
    organizationId?: string
    environment?: ApiEnvironment
    status?: ApiKeyStatus
  }) {
    const qs = new URLSearchParams()
    if (params?.environment) qs.set('environment', params.environment)
    if (params?.status) qs.set('status', params.status)
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    const res = await rawRequest<{
      organization: DeveloperOrgContextSummary
      apiKeys: SafeApiKeyItem[]
    }>(`/developer/api-keys${suffix}`, {
      method: 'GET',
      ...(params?.organizationId ? { headers: { 'X-Organization-Id': params.organizationId } } : {}),
    })
    return res.data!
  },

  async getApiKeyDetail(apiKeyId: string, organizationId?: string) {
    const res = await rawRequest<{
      organization: DeveloperOrgContextSummary
      apiKey: SafeApiKeyItem
      events: ApiKeyEventItem[]
    }>(`/developer/api-keys/${apiKeyId}`, {
      method: 'GET',
      ...(organizationId ? { headers: { 'X-Organization-Id': organizationId } } : {}),
    })
    return res.data!
  },

  async createApiKey(
    payload: {
      name: string
      description?: string
      environment: ApiEnvironment
      scopes: string[]
      allowedIps?: string[]
      expiresAt?: string | null
    },
    organizationId?: string
  ) {
    const res = await rawRequest<{
      apiKey: SafeApiKeyItem
      oneTimeSecret: string
      warning: string
    }>('/developer/api-keys', {
      method: 'POST',
      body: payload,
      ...(organizationId ? { headers: { 'X-Organization-Id': organizationId } } : {}),
    })
    return res.data!
  },

  async updateApiKey(
    apiKeyId: string,
    payload: {
      name?: string
      description?: string | null
      scopes?: string[]
      allowedIps?: string[]
      expiresAt?: string | null
    },
    organizationId?: string
  ) {
    const res = await rawRequest<{ apiKey: SafeApiKeyItem }>(`/developer/api-keys/${apiKeyId}`, {
      method: 'PATCH',
      body: payload,
      ...(organizationId ? { headers: { 'X-Organization-Id': organizationId } } : {}),
    })
    return res.data!
  },

  async rotateApiKey(apiKeyId: string, organizationId?: string) {
    const res = await rawRequest<{
      previousKeyId: string
      apiKey: SafeApiKeyItem
      oneTimeSecret: string
      warning: string
    }>(`/developer/api-keys/${apiKeyId}/rotate`, {
      method: 'POST',
      body: {},
      ...(organizationId ? { headers: { 'X-Organization-Id': organizationId } } : {}),
    })
    return res.data!
  },

  async suspendApiKey(apiKeyId: string, reason?: string, organizationId?: string) {
    const res = await rawRequest<{ apiKey: SafeApiKeyItem }>(
      `/developer/api-keys/${apiKeyId}/suspend`,
      {
        method: 'POST',
        body: { reason },
        ...(organizationId ? { headers: { 'X-Organization-Id': organizationId } } : {}),
      }
    )
    return res.data!
  },

  async revokeApiKey(apiKeyId: string, reason?: string, organizationId?: string) {
    const res = await rawRequest<{ apiKey: SafeApiKeyItem }>(
      `/developer/api-keys/${apiKeyId}/revoke`,
      {
        method: 'POST',
        body: { reason },
        ...(organizationId ? { headers: { 'X-Organization-Id': organizationId } } : {}),
      }
    )
    return res.data!
  },
}

// --- Feature 05: Super Administrator Service Access Control & API Key Oversight API ---

export const adminEntitlementsApi = {
  async getOverview() {
    const res = await rawRequest<AdminEntitlementsOverviewData>('/admin/entitlements/overview', {
      method: 'GET',
    })
    return res.data!
  },

  async listCatalogue(params?: {
    category?: ServiceCategory
    availabilityStatus?: ServiceAvailabilityStatus
    search?: string
  }) {
    const qs = new URLSearchParams()
    if (params?.category) qs.set('category', params.category)
    if (params?.availabilityStatus) qs.set('availabilityStatus', params.availabilityStatus)
    if (params?.search) qs.set('search', params.search)
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    const res = await rawRequest<{ services: AdminServiceCatalogItem[] }>(
      `/admin/entitlements/catalogue${suffix}`,
      { method: 'GET' }
    )
    return res.data!
  },

  async createService(payload: {
    code: string
    name: string
    description: string
    category: ServiceCategory
    isImplemented?: boolean
    availabilityStatus: ServiceAvailabilityStatus
    eligibleAccountTypes: AccountType[]
    availableScopes: string[]
    supportedEnvironments: ApiEnvironment[]
    requiresAdminApproval?: boolean
    requiresKybApproved?: boolean
    isRestricted?: boolean
    defaultRateLimitPerMin?: number
  }) {
    const res = await rawRequest<{ service: AdminServiceCatalogItem }>(
      '/admin/entitlements/catalogue',
      {
        method: 'POST',
        body: payload,
      }
    )
    return res.data!
  },

  async updateService(
    serviceId: string,
    payload: {
      name?: string
      description?: string
      availabilityStatus?: ServiceAvailabilityStatus
      eligibleAccountTypes?: AccountType[]
      availableScopes?: string[]
      supportedEnvironments?: ApiEnvironment[]
      requiresAdminApproval?: boolean
      requiresKybApproved?: boolean
      isRestricted?: boolean
      defaultRateLimitPerMin?: number
    }
  ) {
    const res = await rawRequest<{ service: AdminServiceCatalogItem }>(
      `/admin/entitlements/catalogue/${serviceId}`,
      {
        method: 'PATCH',
        body: payload,
      }
    )
    return res.data!
  },

  async listAccessRequests(params?: {
    status?: AccessRequestStatus
    category?: ServiceCategory
    search?: string
    page?: number
    limit?: number
  }) {
    const qs = new URLSearchParams()
    if (params?.status) qs.set('status', params.status)
    if (params?.category) qs.set('category', params.category)
    if (params?.search) qs.set('search', params.search)
    if (params?.page) qs.set('page', String(params.page))
    if (params?.limit) qs.set('limit', String(params.limit))
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    const res = await rawRequest<{
      requests: ServiceAccessRequestItem[]
      pagination: { page: number; limit: number; total: number; totalPages: number }
    }>(`/admin/entitlements/requests${suffix}`, { method: 'GET' })
    return res.data!
  },

  async approveRequest(
    requestId: string,
    payload: {
      approvedScopes?: string[]
      approvedEnvironments?: ApiEnvironment[]
      rateLimitPerMin?: number | null
      expiresAt?: string | null
      adminNotes?: string
      activateImmediately?: boolean
    }
  ) {
    const res = await rawRequest<{ entitlement: AdminOrgEntitlementRecord }>(
      `/admin/entitlements/requests/${requestId}/approve`,
      {
        method: 'POST',
        body: payload,
      }
    )
    return res.data!
  },

  async rejectRequest(requestId: string, payload: { reason: string; adminNotes?: string }) {
    const res = await rawRequest<{ request: ServiceAccessRequestItem }>(
      `/admin/entitlements/requests/${requestId}/reject`,
      {
        method: 'POST',
        body: payload,
      }
    )
    return res.data!
  },

  async requestMoreInfo(requestId: string, payload: { note: string }) {
    const res = await rawRequest<{ request: ServiceAccessRequestItem }>(
      `/admin/entitlements/requests/${requestId}/request-info`,
      {
        method: 'POST',
        body: payload,
      }
    )
    return res.data!
  },

  async getOrganizationEntitlements(organizationId: string) {
    const res = await rawRequest<{
      organization: {
        id: string
        legalName: string
        tradingName: string | null
        kind: string
        status: string
        verificationStatus: string
        officialEmail: string
        countryOfRegistration: string
      }
      entitlements: AdminOrgEntitlementRecord[]
      requests: ServiceAccessRequestItem[]
      apiKeys: SafeApiKeyItem[]
      history: EntitlementAuditHistoryItem[]
    }>(`/admin/entitlements/organizations/${organizationId}`, { method: 'GET' })
    return res.data!
  },

  async assignEntitlement(payload: {
    organizationId: string
    serviceCode: string
    approvedScopes?: string[]
    approvedEnvironments?: ApiEnvironment[]
    rateLimitPerMin?: number | null
    expiresAt?: string | null
    adminNotes?: string
    activateImmediately?: boolean
  }) {
    const res = await rawRequest<{ entitlement: AdminOrgEntitlementRecord }>(
      '/admin/entitlements/assign',
      {
        method: 'POST',
        body: payload,
      }
    )
    return res.data!
  },

  async activateEntitlement(entitlementId: string, reason?: string) {
    const res = await rawRequest<{ entitlement: AdminOrgEntitlementRecord }>(
      `/admin/entitlements/${entitlementId}/activate`,
      {
        method: 'POST',
        body: { reason },
      }
    )
    return res.data!
  },

  async suspendEntitlement(entitlementId: string, reason: string) {
    const res = await rawRequest<{ entitlement: AdminOrgEntitlementRecord }>(
      `/admin/entitlements/${entitlementId}/suspend`,
      {
        method: 'POST',
        body: { reason },
      }
    )
    return res.data!
  },

  async restoreEntitlement(entitlementId: string, reason?: string) {
    const res = await rawRequest<{ entitlement: AdminOrgEntitlementRecord }>(
      `/admin/entitlements/${entitlementId}/restore`,
      {
        method: 'POST',
        body: { reason },
      }
    )
    return res.data!
  },

  async revokeEntitlement(entitlementId: string, reason: string) {
    const res = await rawRequest<{ entitlement: AdminOrgEntitlementRecord }>(
      `/admin/entitlements/${entitlementId}/revoke`,
      {
        method: 'POST',
        body: { reason },
      }
    )
    return res.data!
  },

  async bulkManageEntitlements(payload: {
    organizationId: string
    serviceCodes: string[]
    action: 'ASSIGN_ACTIVE' | 'SUSPEND' | 'REVOKE'
    approvedEnvironments?: ApiEnvironment[]
    reason: string
  }) {
    const res = await rawRequest<{
      results: Array<{ serviceCode: string; ok: boolean; status?: string; error?: string }>
    }>('/admin/entitlements/bulk', {
      method: 'POST',
      body: payload,
    })
    return res.data!
  },

  async listAllApiKeys(params?: {
    search?: string
    organizationId?: string
    environment?: ApiEnvironment
    status?: ApiKeyStatus
    page?: number
    limit?: number
  }) {
    const qs = new URLSearchParams()
    if (params?.search) qs.set('search', params.search)
    if (params?.organizationId) qs.set('organizationId', params.organizationId)
    if (params?.environment) qs.set('environment', params.environment)
    if (params?.status) qs.set('status', params.status)
    if (params?.page) qs.set('page', String(params.page))
    if (params?.limit) qs.set('limit', String(params.limit))
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    const res = await rawRequest<{
      apiKeys: SafeApiKeyItem[]
      pagination: { page: number; limit: number; total: number; totalPages: number }
    }>(`/admin/api-keys${suffix}`, { method: 'GET' })
    return res.data!
  },

  async getApiKeyEvents(apiKeyId: string) {
    const res = await rawRequest<{
      apiKey: SafeApiKeyItem
      events: ApiKeyEventItem[]
    }>(`/admin/api-keys/${apiKeyId}/events`, { method: 'GET' })
    return res.data!
  },

  async suspendApiKey(apiKeyId: string, reason: string) {
    const res = await rawRequest<{ apiKey: SafeApiKeyItem }>(
      `/admin/api-keys/${apiKeyId}/suspend`,
      {
        method: 'POST',
        body: { reason },
      }
    )
    return res.data!
  },

  async revokeApiKey(apiKeyId: string, reason: string) {
    const res = await rawRequest<{ apiKey: SafeApiKeyItem }>(
      `/admin/api-keys/${apiKeyId}/revoke`,
      {
        method: 'POST',
        body: { reason },
      }
    )
    return res.data!
  },
}

