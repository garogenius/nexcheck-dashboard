export type AccountType = 'INDIVIDUAL' | 'BUSINESS_CORPORATE' | 'BANKING_ENTERPRISE'

export type UserRole =
  | 'INDIVIDUAL_USER'
  | 'BUSINESS_ADMIN'
  | 'BUSINESS_MEMBER'
  | 'ENTERPRISE_ADMIN'
  | 'COMPLIANCE_OFFICER'
  | 'SECURITY_ANALYST'
  | 'SUPER_ADMIN'
  | 'PLATFORM_ADMIN'
  | 'COMPLIANCE_ADMIN'
  | 'TECHNICAL_ADMIN'
  | 'SUPPORT_ADMIN'
  | 'READ_ONLY_AUDITOR'

export type InternalAdminRole =
  | 'SUPER_ADMIN'
  | 'PLATFORM_ADMIN'
  | 'COMPLIANCE_ADMIN'
  | 'TECHNICAL_ADMIN'
  | 'SUPPORT_ADMIN'
  | 'READ_ONLY_AUDITOR'

export type OrganizationKind = 'BUSINESS_CORPORATE' | 'BANKING_ENTERPRISE'
export type OrganizationRole = 'OWNER' | 'ADMIN' | 'DEVELOPER' | 'VIEWER'
export type OrganizationStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED' | 'SUSPENDED'
export type VerificationStatus =
  | 'UNVERIFIED'
  | 'PENDING_REVIEW'
  | 'IN_REVIEW'
  | 'APPROVED'
  | 'REJECTED'

export interface UserProfile {
  id: string
  fullName: string
  email: string
  phoneNumber: string
  accountType: AccountType | null
  role: UserRole
  isInternalAdmin: boolean
  accountStatus: string
  kycStatus?: VerificationStatus | string
  organizationName: string | null
  activeOrganizationId: string | null
  defaultOrganizationId: string | null
  onboardingStatus: string
  onboardingCompleted: boolean
  emailVerified: boolean
  twoFactorEnabled: boolean
  twoFactorRequired: boolean
  onboardingRoute: string
  createdAt: string
}

export interface AuthSessionData {
  requiresTwoFactor?: false
  accessToken: string
  refreshToken?: string
  expiresIn: number
  refreshExpiresAt?: string
  rememberMe?: boolean
  sessionId: string
  user: UserProfile
  permissions: string[]
  onboardingRoute: string
  twoFactorEnabled?: boolean
  backupCodes?: string[]
}

export interface TwoFactorChallengeData {
  requiresTwoFactor: true
  twoFactorSetupRequired: boolean
  twoFactorToken: string
  expiresIn: number
  user: UserProfile
}

export type LoginResponseData = AuthSessionData | TwoFactorChallengeData

export interface TwoFactorSetupData {
  secret: string
  otpauthUri: string
  qrCodeDataUrl: string
  issuer: string
  accountName: string
}

export interface RegisterPayload {
  fullName: string
  email: string
  phoneNumber: string
  password: string
  confirmPassword: string
  termsAccepted: boolean
}

export interface SelectAccountTypePayload {
  accountType: AccountType
  organizationName?: string
}

export interface LoginPayload {
  email: string
  password: string
  rememberMe: boolean
}

// --- Feature 02 Types ---

export type ProofOfAddressType = 'BANK_STATEMENT' | 'UTILITY_BILL' | 'METER_NUMBER'

export interface IndividualProfileData {
  id: string
  userId: string
  fullName: string
  email: string
  phoneNumber: string
  profilePictureUrl: string | null
  country: string | null
  state: string | null
  city: string | null
  residentialAddress: string | null
  proofOfAddressType?: ProofOfAddressType | null
  proofOfAddressUrl?: string | null
  proofOfAddressMeterNumber?: string | null
  dateOfBirth: string | null
  gender: 'MALE' | 'FEMALE' | 'NON_BINARY' | 'PREFER_NOT_TO_SAY' | null
  completionPercentage: number
  isComplete: boolean
  accountStatus: string
  createdAt: string
  updatedAt: string
}

export interface AuthorizedRepresentative {
  fullName: string
  title: string
  email: string
  phone: string
}

export interface KybDocumentMetadata {
  documentType: string
  referenceNumber?: string | null
  prepared: boolean
}

export interface UploadedOnboardingDocumentRef {
  mediaId: string
  documentType: ComplianceDocumentType
  documentTitle: string
  documentNumber?: string | null
  fileUrl?: string | null
  filename?: string
}

export interface EnterpriseProfileDetails {
  institutionType: string
  regulatoryAuthority: string | null
  licenseNumber: string | null
  regulatoryIdentifier: string | null
  authorizedRepresentatives: AuthorizedRepresentative[]
  complianceContactName: string
  complianceContactEmail: string
  complianceContactPhone: string
  technicalContactName: string
  technicalContactEmail: string
  technicalContactPhone: string
}

export interface OrganizationProfileData {
  id: string
  kind: OrganizationKind
  legalName: string
  tradingName: string | null
  businessType: string | null
  industry: string | null
  countryOfRegistration: string
  state?: string | null
  registrationNumber: string | null
  tinNumber?: string | null
  officialEmail: string
  officialPhone: string
  website: string | null
  registeredAddress: string
  operationalAddress: string | null
  proofOfAddressType?: ProofOfAddressType | null
  proofOfAddressUrl?: string | null
  proofOfAddressMeterNumber?: string | null
  logoUrl: string | null
  description: string | null
  authorizedRepresentative: AuthorizedRepresentative | null
  kybDocumentsMetadata: KybDocumentMetadata[]
  status: OrganizationStatus
  verificationStatus: VerificationStatus
  reviewNotes: string | null
  reviewedAt: string | null
  archivedAt: string | null
  createdAt: string
  updatedAt: string
  enterpriseProfile: EnterpriseProfileDetails | null
  membership?: {
    id: string
    role: OrganizationRole
    permissions: string[]
    isActiveContext: boolean
    isDefault: boolean
  }
  memberCount?: number
  createdBy?: { id: string; fullName: string; email: string; kycStatus?: VerificationStatus | string }
  reviewedBy?: { id: string; fullName: string; email: string } | null
  members?: OrganizationMemberData[]
  documents?: OrganizationDocumentItem[]
}

export interface OrganizationMemberData {
  id: string
  organizationId?: string
  userId?: string
  role: OrganizationRole
  status: string
  permissions?: string[]
  joinedAt: string
  user: {
    id: string
    fullName: string
    email: string
    phoneNumber?: string
    accountStatus: string
  }
}

export interface OnboardingProgressData {
  accountType: AccountType | null
  onboardingStatus: string
  currentStep: number
  completedSteps: number[]
  draftData: Record<string, unknown>
  completedAt: string | null
  organizationsCount?: number
  individualProfileComplete?: boolean
}

export interface AdminOverviewData {
  metrics: {
    totalUsers: number
    individualAccounts: number
    businessAccounts: number
    enterpriseAccounts: number
    internalAdminAccounts: number
    activeAccounts: number
    suspendedAccounts: number
    pendingVerificationAccounts: number
    totalOrganizations: number
    businessOrganizations: number
    enterpriseOrganizations: number
    pendingOrganizationReviews: number
    approvedOrganizations: number
    totalApiRequests?: number
    totalVerifications?: number
    openIncidents?: number
    serverUptimeSeconds?: number
    databaseLatencyMs?: number
  }
  recentPlatformActivities: Array<{
    id: string
    action: string
    severity: string
    outcome: string
    email: string | null
    accountType: AccountType | null
    reason: string | null
    ipAddress: string | null
    createdAt: string
  }>
  recentAdminActions: Array<{
    id: string
    actorEmail: string
    actorRole: UserRole
    action: string
    targetType: string
    targetId: string | null
    summary: string
    createdAt: string
  }>
  recentIncidents?: PlatformIncidentItem[]
}

export interface AdminUserRow extends UserProfile {
  organizationsCount: number
  lastLoginAt: string | null
}

export interface RolePermissionMatrixData {
  adminRoles: Array<{ role: InternalAdminRole; permissions: string[] }>
  organizationRoles: Array<{ role: OrganizationRole; permissions: string[] }>
  customerRoles: Array<{ role: UserRole; permissions: string[] }>
}

export interface AdminAuditLogsData {
  adminLogs: Array<{
    id: string
    actorUserId: string
    actorEmail: string
    actorRole: UserRole
    action: string
    targetType: string
    targetId: string | null
    summary: string
    ipAddress: string | null
    createdAt: string
  }>
  securityLogs: Array<{
    id: string
    action: string
    severity: string
    outcome: string
    email: string | null
    accountType: AccountType | null
    reason: string | null
    ipAddress: string | null
    createdAt: string
  }>
}

export interface PlatformSettingItem {
  key: string
  value: unknown
  description: string | null
  updatedByUserId: string | null
  updatedAt: string
}

// --- Feature 03 Types ---

export type ApiEnvironment = 'SANDBOX' | 'LIVE'
export type DateRangeKey = '7d' | '30d' | '90d'

export interface DailySeriesPoint {
  date: string
  total: number
  success: number
  failed: number
  pending?: number
}

export interface NotificationItem {
  id: string
  category: string
  title: string
  message: string
  read: boolean
  readAt: string | null
  createdAt: string
}

export interface UserPreferenceData {
  emailNotifications: boolean
  securityAlerts: boolean
  verificationAlerts: boolean
  marketingUpdates: boolean
  identityDataConsent: boolean
  consentUpdatedAt: string | null
  activeEnvironment: ApiEnvironment
  updatedAt: string
}

export interface ActiveSessionItem {
  id: string
  ipAddress: string | null
  userAgent: string | null
  rememberMe: boolean
  twoFactorVerified: boolean
  isCurrent: boolean
  lastUsedAt: string
  createdAt: string
  expiresAt: string
}

export interface VerificationRecordItem {
  id: string
  category: 'IDENTITY' | 'DOCUMENT' | 'BIOMETRIC' | 'NAME_ENQUIRY'
  serviceName: string
  subjectReference: string
  status: 'PENDING' | 'SUCCESS' | 'FAILED'
  latencyMs: number
  environment: ApiEnvironment
  createdAt: string
}

export interface ApiRequestLogItem {
  id: string
  environment: ApiEnvironment
  service: string
  endpoint: string
  method: string
  statusCode: number
  success: boolean
  responseTimeMs: number
  createdAt: string
}

export interface PlatformIncidentItem {
  id: string
  title: string
  service: string
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  status: 'INVESTIGATING' | 'IDENTIFIED' | 'MONITORING' | 'RESOLVED'
  summary: string
  resolvedAt: string | null
  createdAt: string
  updatedAt: string
  reportedBy?: { id: string; fullName: string; email: string } | null
}

export interface IndividualDashboardData {
  range: DateRangeKey
  welcomeName: string
  accountStatus: string
  profileCompletionPercentage: number
  profileComplete: boolean
  identityVerificationStatus: string
  individualProfile: IndividualProfileData | null
  metrics: {
    totalVerifications: number
    successfulVerifications: number
    pendingVerifications: number
    failedVerifications: number
  }
  dailySeries: DailySeriesPoint[]
  availableVerificationServices: Array<{
    code: string
    name: string
    description: string
    status: string
  }>
  nexPass: {
    status: string
    credentialStatus: string
    notice: string
    availableCredentials: Array<{
      type: string
      title: string
      requirement: string
      status: string
    }>
    credentialHistory: Array<{ id: string; action: string; timestamp: string }>
  }
  privacyConsent: {
    identityDataConsent: boolean
    consentUpdatedAt: string | null
  }
  recentVerifications: VerificationRecordItem[]
  recentActivities: Array<{
    id: string
    action: string
    severity: string
    outcome: string
    ipAddress: string | null
    reason: string | null
    createdAt: string
  }>
  notifications: {
    unreadCount: number
    items: NotificationItem[]
  }
}

export interface BusinessDashboardData {
  hasOrganization: boolean
  range: DateRangeKey
  environment: ApiEnvironment
  organization: OrganizationProfileData | null
  metrics: {
    apiRequestVolume: number
    totalVerifications: number
    successfulVerifications: number
    failedVerifications: number
    pendingVerifications: number
    apiSuccessRate: number
    avgResponseTimeMs: number
  }
  dailyApiSeries: DailySeriesPoint[]
  apiByService: Array<{
    service: string
    total: number
    success: number
    failed: number
    avgLatencyMs: number
  }>
  verificationByCategory: Record<
    'IDENTITY' | 'DOCUMENT' | 'BIOMETRIC',
    { total: number; success: number; failed: number; pending: number }
  >
  environmentBreakdown: { sandbox: number; live: number }
  recentApiActivities: ApiRequestLogItem[]
  recentVerifications?: VerificationRecordItem[]
  recentBusinessActivities: Array<{
    id: string
    action: string
    severity: string
    outcome: string
    email: string | null
    reason: string | null
    createdAt: string
  }>
  notifications: {
    unreadCount: number
    items: NotificationItem[]
  }
}

export interface EnterpriseDashboardData {
  hasOrganization: boolean
  range: DateRangeKey
  environment: ApiEnvironment
  institution: OrganizationProfileData | null
  metrics?: {
    totalApiRequests: number
    totalIdentityVerifications: number
    accountNameEnquiryRequests: number
    idempotencyOperations: number
    fraudScoringRequests: number
    blockedOrFlaggedTransactions: number
    apiAvailability: number
    apiSuccessRate: number
    avgResponseTimeMs: number
  }
  identityOperations?: {
    total: number
    success: number
    failed: number
    pending: number
    successRate: number
    failureRate: number
    dailySeries: DailySeriesPoint[]
    recentActivities: VerificationRecordItem[]
  }
  transactionSecurity?: {
    idempotencyOperations: number
    duplicatesPrevented: number
    payloadMismatches: number
    fraudScoringRequests: number
    blockedOrFlagged: number
    riskDistribution: Record<'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL', number>
    recentEvents: Array<{
      id: string
      eventType: string
      riskLevel: string
      riskScore: number | null
      referenceId: string
      summary: string
      createdAt: string
    }>
  }
  bankingIntelligence?: {
    totalEnquiries: number
    matched: number
    partialMatch: number
    mismatch: number
    avgMatchScore: number
    bankDirectoryCount: number
    bankNetworkHealth: Array<{
      bankCode: string
      bankName: string
      status: string
      enquiries: number
      avgLatencyMs: number
    }>
    recentEnquiries: Array<{
      id: string
      bankCode: string
      bankName: string
      matchScore: number | null
      status: string
      bankHealthStatus: string
      latencyMs: number
      createdAt: string
    }>
  }
  apiOverview?: {
    dailySeries: DailySeriesPoint[]
    byService: Array<{ service: string; total: number; success: number; failed: number }>
    recentRequests: ApiRequestLogItem[]
  }
  recentSecurityAudit?: Array<{
    id: string
    action: string
    severity: string
    outcome: string
    email: string | null
    ipAddress: string | null
    reason: string | null
    createdAt: string
  }>
  notifications?: {
    unreadCount: number
    items: NotificationItem[]
  }
}

export interface AdminMonitoringData {
  range: DateRangeKey
  health: {
    apiServiceStatus: string
    databaseStatus: string
    databaseLatencyMs: number
    serverUptimeSeconds: number
    memoryRssMb: number
    availabilityPercent: number
  }
  metrics: {
    totalRequests: number
    failedRequests: number
    errorRatePercent: number
    avgLatencyMs: number
    openIncidents: number
  }
  dailySeries: DailySeriesPoint[]
  serviceBreakdown: Array<{
    service: string
    requests: number
    errors: number
    errorRatePercent: number
    avgLatencyMs: number
  }>
  incidents: PlatformIncidentItem[]
  recentSystemActivities: Array<{
    id: string
    action: string
    severity: string
    outcome: string
    email: string | null
    reason: string | null
    createdAt: string
  }>
}

// --- KYC & Compliance Document Types ---

export type ComplianceDocumentType =
  | 'CAC_CERTIFICATE'
  | 'MEMART'
  | 'CAC_STATUS_REPORT'
  | 'TIN_CERTIFICATE'
  | 'BOARD_RESOLUTION'
  | 'REGULATORY_LICENSE'
  | 'DIRECTOR_ID'
  | 'UTILITY_BILL'
  | 'BANK_STATEMENT'
  | 'OTHER_DOCUMENT'

export interface OrganizationDocumentItem {
  id: string
  organizationId: string
  mediaId: string
  documentType: ComplianceDocumentType
  documentTitle: string
  documentNumber: string | null
  provider?: string
  fileUrl: string
  filename: string
  mimeType: string
  sizeBytes: number
  reviewStatus: 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | string
  reviewNotes: string | null
  reviewedAt?: string | null
  uploadedBy?: { id: string; fullName: string; email: string } | null
  reviewedBy?: { id: string; fullName: string; email: string } | null
  createdAt: string
}

export interface WalletVirtualAccountItem {
  bankCode: string
  bankName: string
  accountNumber: string
  accountName: string
}

export interface CustomerWalletData {
  id: string
  accountReference: string
  accountName: string
  accountNumber: string | null
  bankName: string | null
  bankCode: string | null
  accounts: WalletVirtualAccountItem[]
  currencyCode: string
  availableBalance: number
  ledgerBalance: number
  status: 'PENDING_PROVISIONING' | 'ACTIVE' | 'SUSPENDED'
  statusReason: string | null
  provisionedAt: string | null
  createdAt: string
}

export interface IdentityVerificationCheckItem {
  id: string
  organizationId: string | null
  subjectRole: 'INDIVIDUAL' | 'DIRECTOR' | 'AUTHORIZED_REP' | string
  subjectName: string
  checkType: 'NIN' | 'BVN' | 'ADDRESS_LIVE_METER' | 'ADDRESS_MANUAL_FIELD' | string
  maskedIdentifier: string
  provider: string
  providerReference: string | null
  status: 'PENDING' | 'VERIFIED' | 'FAILED' | string
  consentReference: string
  resultSummary: Record<string, unknown> | null
  failureReason: string | null
  latencyMs: number
  createdAt: string
}

// --- Feature 05: API Key Management, Service Catalogue, Entitlements & Admin Access Approval ---

export type ServiceCategory =
  | 'IDENTITY_VERIFICATION'
  | 'BANKING_INTELLIGENCE'
  | 'TRANSACTION_SECURITY'
  | 'THREAT_INTELLIGENCE'
  | 'BILL_PAYMENTS'
  | 'VAPT_SECURITY'

export type ServiceAvailabilityStatus =
  | 'AVAILABLE'
  | 'COMING_SOON'
  | 'UNDER_DEVELOPMENT'
  | 'TEMPORARILY_UNAVAILABLE'
  | 'DISABLED'

export type EntitlementStatus =
  | 'NOT_REQUESTED'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'ACTIVE'
  | 'SUSPENDED'
  | 'REVOKED'
  | 'REJECTED'

export type AccessRequestStatus =
  | 'PENDING_REVIEW'
  | 'INFO_REQUESTED'
  | 'APPROVED'
  | 'REJECTED'
  | 'WITHDRAWN'

export type ApiKeyStatus = 'ACTIVE' | 'SUSPENDED' | 'REVOKED' | 'EXPIRED'

export interface DeveloperOrgContextSummary {
  organizationId: string
  organizationKind: OrganizationKind
  organizationName: string
  organizationStatus: string
  verificationStatus: string
  membershipRole: OrganizationRole
  kybApproved?: boolean
  kycStatus?: string
  kycApproved?: boolean
  canCreateLiveApiKey?: boolean
  liveApiKeyBlockReason?: string | null
}

export interface DeveloperCatalogueServiceItem {
  id: string
  code: string
  name: string
  description: string
  category: ServiceCategory
  isImplemented: boolean
  availabilityStatus: ServiceAvailabilityStatus
  eligibleAccountTypes: AccountType[]
  availableScopes: string[]
  supportedEnvironments: ApiEnvironment[]
  requiresAdminApproval: boolean
  requiresKybApproved: boolean
  isRestricted: boolean
  defaultRateLimitPerMin: number
  documentationSlug: string | null
  isEligibleForOrganization: boolean
  canRequest: boolean
  entitlement: {
    id: string | null
    status: EntitlementStatus
    approvedScopes: string[]
    approvedEnvironments: ApiEnvironment[]
    rateLimitPerMin: number | null
    approvedAt: string | null
    activatedAt: string | null
    suspendedAt: string | null
    revokedAt: string | null
    expiresAt: string | null
    statusReason: string | null
    adminNotes: string | null
  }
  latestRequest: {
    id: string
    status: AccessRequestStatus
    requestedScopes: string[]
    requestedEnvironments: ApiEnvironment[]
    businessJustification: string
    reviewNotes: string | null
    rejectionReason: string | null
    infoRequestedNote: string | null
    createdAt: string
    reviewedAt: string | null
  } | null
}

export interface DeveloperCatalogueResponse {
  organization: DeveloperOrgContextSummary
  summary: {
    totalServices: number
    availableServices: number
    activeEntitlements: number
    pendingRequests: number
  }
  services: DeveloperCatalogueServiceItem[]
}

export interface OrganizationEntitlementItem {
  id: string
  serviceId: string
  serviceCode: string
  serviceName: string
  category: ServiceCategory
  isImplemented: boolean
  availabilityStatus: ServiceAvailabilityStatus
  status: EntitlementStatus
  approvedScopes: string[]
  approvedEnvironments: ApiEnvironment[]
  rateLimitPerMin: number
  approvedAt: string | null
  activatedAt: string | null
  suspendedAt: string | null
  revokedAt: string | null
  expiresAt: string | null
  statusReason: string | null
  adminNotes: string | null
  updatedAt: string
}

export interface EntitlementAuditHistoryItem {
  id: string
  organizationId: string
  entitlementId: string | null
  serviceCode: string
  action: string
  previousStatus: string | null
  nextStatus: string | null
  actorUserId: string
  actorEmail: string
  actorRole: UserRole
  reason: string | null
  metadata: Record<string, unknown> | null
  createdAt: string
  organization?: { id: string; legalName: string; tradingName: string | null }
}

export interface DeveloperEntitlementsResponse {
  organization: DeveloperOrgContextSummary
  allowedScopesByEnvironment: Record<ApiEnvironment, string[]>
  approvedEnvironments: ApiEnvironment[]
  entitlements: OrganizationEntitlementItem[]
  history: EntitlementAuditHistoryItem[]
}

export interface ServiceAccessRequestItem {
  id: string
  organizationId: string
  serviceId: string
  requestedScopes: string[]
  requestedEnvironments: ApiEnvironment[]
  businessJustification: string
  expectedMonthlyVolume: string | null
  useCaseSummary: string | null
  status: AccessRequestStatus
  reviewNotes: string | null
  rejectionReason: string | null
  infoRequestedNote: string | null
  createdAt: string
  reviewedAt: string | null
  organization?: {
    id: string
    legalName: string
    tradingName: string | null
    kind: OrganizationKind
    status?: string
    verificationStatus?: string
  }
  service: {
    id: string
    code: string
    name: string
    category: ServiceCategory
    availabilityStatus: ServiceAvailabilityStatus
    isImplemented: boolean
    availableScopes?: string[]
    supportedEnvironments?: ApiEnvironment[]
  }
  requestedBy?: { id: string; fullName: string; email: string } | null
  reviewedBy?: { id: string; fullName: string; email: string } | null
}

export interface SafeApiKeyItem {
  id: string
  organizationId: string
  keyId: string
  name: string
  description: string | null
  environment: ApiEnvironment
  keyPrefix: string
  keyLast4: string
  maskedKey: string
  scopes: string[]
  allowedIps: string[]
  status: ApiKeyStatus
  statusReason: string | null
  expiresAt: string | null
  lastUsedAt: string | null
  lastUsedIp: string | null
  usageCount: number
  rotatedFromKeyId: string | null
  createdBy: { id: string; fullName: string; email: string } | null
  suspendedAt: string | null
  revokedAt: string | null
  createdAt: string
  updatedAt: string
  organization?: {
    id: string
    legalName: string
    tradingName: string | null
    kind: OrganizationKind
    status?: string
  }
}

export interface ApiKeyEventItem {
  id: string
  apiKeyId: string
  organizationId: string
  eventType: string
  actorUserId: string | null
  actorEmail: string | null
  actorRole: string | null
  ipAddress: string | null
  reason: string | null
  metadata: Record<string, unknown> | null
  createdAt: string
}

export interface AdminEntitlementsOverviewData {
  metrics: {
    totalServices: number
    availableServices: number
    roadmapServices: number
    pendingRequests: number
    infoRequestedCount: number
    activeEntitlements: number
    suspendedEntitlements: number
    revokedEntitlements: number
    activeApiKeys: number
    suspendedApiKeys: number
    revokedApiKeys: number
  }
  pendingQueuePreview: ServiceAccessRequestItem[]
  recentHistory: EntitlementAuditHistoryItem[]
}

export interface AdminServiceCatalogItem {
  id: string
  code: string
  name: string
  description: string
  category: ServiceCategory
  isImplemented: boolean
  availabilityStatus: ServiceAvailabilityStatus
  eligibleAccountTypes: AccountType[]
  availableScopes: string[]
  supportedEnvironments: ApiEnvironment[]
  requiresAdminApproval: boolean
  requiresKybApproved: boolean
  isRestricted: boolean
  defaultRateLimitPerMin: number
  documentationSlug: string | null
  _count?: {
    entitlements: number
    accessRequests: number
  }
}

export interface AdminOrgEntitlementRecord {
  id: string
  organizationId: string
  serviceId: string
  status: EntitlementStatus
  approvedScopes: string[]
  approvedEnvironments: ApiEnvironment[]
  rateLimitPerMin: number | null
  approvedAt: string | null
  activatedAt: string | null
  suspendedAt: string | null
  revokedAt: string | null
  expiresAt: string | null
  adminNotes: string | null
  statusReason: string | null
  updatedAt: string
  service: AdminServiceCatalogItem
  approvedBy?: { id: string; fullName: string; email: string } | null
  activatedBy?: { id: string; fullName: string; email: string } | null
  suspendedBy?: { id: string; fullName: string; email: string } | null
  revokedBy?: { id: string; fullName: string; email: string } | null
}


