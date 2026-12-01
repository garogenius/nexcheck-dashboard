'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { authApi, clearSessionTokens, setSessionTokens } from '@/lib/api'
import type {
  AuthSessionData,
  LoginPayload,
  LoginResponseData,
  UserProfile,
} from '@/lib/types'

interface AuthContextValue {
  user: UserProfile | null
  permissions: string[]
  sessionId: string | null
  twoFactorVerified: boolean
  isLoading: boolean
  isAuthenticated: boolean
  restoreSession: () => Promise<UserProfile | null>
  login: (payload: LoginPayload) => Promise<LoginResponseData>
  completeSession: (session: AuthSessionData) => void
  logout: (allDevices?: boolean) => Promise<void>
  updateUser: (user: UserProfile) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [permissions, setPermissions] = useState<string[]>([])
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [twoFactorVerified, setTwoFactorVerified] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  const restoreSession = useCallback(async (): Promise<UserProfile | null> => {
    try {
      const profile = await authApi.me()
      setUser(profile.user)
      setPermissions(profile.permissions)
      setSessionId(profile.sessionId)
      setTwoFactorVerified(profile.twoFactorVerified)
      return profile.user
    } catch {
      setUser(null)
      setPermissions([])
      setSessionId(null)
      setTwoFactorVerified(false)
      clearSessionTokens()
      return null
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void restoreSession()
  }, [restoreSession])

  const completeSession = useCallback((session: AuthSessionData) => {
    if (session.accessToken) {
      setSessionTokens({
        accessToken: session.accessToken,
        refreshToken: session.refreshToken,
        rememberMe: session.rememberMe,
      })
    }
    setUser(session.user)
    setPermissions(session.permissions ?? [])
    setSessionId(session.sessionId)
    setTwoFactorVerified(Boolean(session.user.twoFactorEnabled))
    setIsLoading(false)
  }, [])

  const login = useCallback(
    async (payload: LoginPayload): Promise<LoginResponseData> => {
      const result = await authApi.login(payload)
      if (!result.requiresTwoFactor) {
        completeSession(result)
      }
      return result
    },
    [completeSession]
  )

  const logout = useCallback(async (allDevices = false) => {
    await authApi.logout(allDevices)
    setUser(null)
    setPermissions([])
    setSessionId(null)
    setTwoFactorVerified(false)
  }, [])

  const updateUser = useCallback((nextUser: UserProfile) => {
    setUser(nextUser)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      permissions,
      sessionId,
      twoFactorVerified,
      isLoading,
      isAuthenticated: Boolean(user),
      restoreSession,
      login,
      completeSession,
      logout,
      updateUser,
    }),
    [
      user,
      permissions,
      sessionId,
      twoFactorVerified,
      isLoading,
      restoreSession,
      login,
      completeSession,
      logout,
      updateUser,
    ]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider.')
  }
  return ctx
}
