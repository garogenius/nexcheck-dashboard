import type {
  AuthSessionData,
  LoginPayload,
  LoginResponseData,
  RegisterPayload,
  TwoFactorSetupData,
  UserProfile,
} from './types'

const API_BASE =
  (process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000/api/v1').replace(/\/$/, '')

let inMemoryAccessToken: string | null = null
let pendingRefreshPromise: Promise<AuthSessionData | null> | null = null

export function setAccessToken(token: string | null): void {
  inMemoryAccessToken = token
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken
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
  } = {}
): Promise<ApiEnvelope<T>> {
  const method = options.method ?? 'GET'
  const headers: Record<string, string> = {
    Accept: 'application/json',
  }

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  if (inMemoryAccessToken) {
    headers.Authorization = `Bearer ${inMemoryAccessToken}`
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
        const res = await rawRequest<AuthSessionData>('/auth/refresh', {
          method: 'POST',
          body: {},
          retryOnExpire: false,
        })
        if (res.data?.accessToken) {
          setAccessToken(res.data.accessToken)
          return res.data
        }
        return null
      } catch {
        setAccessToken(null)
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
      setAccessToken(data.accessToken)
    }
    return data
  },

  async logout(allDevices = false) {
    try {
      await rawRequest('/auth/logout', {
        method: 'POST',
        body: { allDevices },
        retryOnExpire: false,
      })
    } finally {
      setAccessToken(null)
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
    const res = await rawRequest<{ reset: boolean; message: string }>('/auth/reset-password', {
      method: 'POST',
      body: payload,
      retryOnExpire: false,
    })
    return res.data!
  },

  async verifyEmail(token: string) {
    const res = await rawRequest<{
      verified: boolean
      user: UserProfile
      twoFactorRequired: boolean
      onboardingRoute: string
    }>('/auth/verify-email', {
      method: 'POST',
      body: { token },
      retryOnExpire: false,
    })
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
    const res = await rawRequest<AuthSessionData | { twoFactorEnabled?: boolean; verified?: boolean; backupCodes?: string[]; user: UserProfile }>(
      '/auth/2fa/verify',
      {
        method: 'POST',
        body: payload,
        retryOnExpire: !payload.twoFactorToken,
      }
    )
    const data = res.data!
    if ('accessToken' in data && data.accessToken) {
      setAccessToken(data.accessToken)
    }
    return data
  },

  async disableTwoFactor(payload: { password: string; code: string }) {
    const res = await rawRequest<{ twoFactorEnabled: boolean; user: UserProfile }>(
      '/auth/2fa/disable',
      {
        method: 'POST',
        body: payload,
      }
    )
    return res.data!
  },

  async selectAccountType(payload: {
    accountType: 'INDIVIDUAL' | 'BUSINESS_CORPORATE' | 'BANKING_ENTERPRISE'
    organizationName?: string
  }): Promise<LoginResponseData> {
    const res = await rawRequest<LoginResponseData>('/auth/onboarding/account-type', {
      method: 'POST',
      body: payload,
    })
    const data = res.data!
    if (!data.requiresTwoFactor && data.accessToken) {
      setAccessToken(data.accessToken)
    }
    return data
  },

  async checkOnboardingAccess(accountType: 'individual' | 'business' | 'enterprise') {
    const res = await rawRequest<{
      accountType: string
      stage: string
      userId: string
      twoFactorVerified?: boolean
    }>(`/auth/onboarding/${accountType}`, { method: 'GET' })
    return res.data!
  },
}
