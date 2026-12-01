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
  registrationNumber: string | null
  officialEmail: string
  officialPhone: string
  website: string | null
  registeredAddress: string
  operationalAddress: string | null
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
  createdBy?: { id: string; fullName: string; email: string }
  reviewedBy?: { id: string; fullName: string; email: string } | null
  members?: OrganizationMemberData[]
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
