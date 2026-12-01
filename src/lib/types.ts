export type AccountType = 'INDIVIDUAL' | 'BUSINESS_CORPORATE' | 'BANKING_ENTERPRISE'

export type UserRole =
  | 'INDIVIDUAL_USER'
  | 'BUSINESS_ADMIN'
  | 'BUSINESS_MEMBER'
  | 'ENTERPRISE_ADMIN'
  | 'COMPLIANCE_OFFICER'
  | 'SECURITY_ANALYST'
  | 'PLATFORM_ADMIN'

export interface UserProfile {
  id: string
  fullName: string
  email: string
  phoneNumber: string
  accountType: AccountType | null
  role: UserRole
  accountStatus: string
  organizationName: string | null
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
