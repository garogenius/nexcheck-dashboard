'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import {
  Building2,
  Check,
  ChevronDown,
  ClipboardCheck,
  LayoutDashboard,
  Loader2,
  LogOut,
  Plus,
  User,
} from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { ApiClientError, organizationsApi } from '@/lib/api'
import { assetUrl } from '@/lib/assets'
import type { OrganizationProfileData } from '@/lib/types'

interface CustomerShellProps {
  title: string
  subtitle?: string
  children: ReactNode
  onActiveOrganizationChange?: (orgId: string) => void
}

export function CustomerShell({
  title,
  subtitle,
  children,
  onActiveOrganizationChange,
}: CustomerShellProps) {
  const router = useRouter()
  const pathname = usePathname()
  const { user, isLoading, logout, restoreSession } = useAuth()

  const [organizations, setOrganizations] = useState<OrganizationProfileData[]>([])
  const [activeOrgId, setActiveOrgId] = useState<string | null>(null)
  const [switcherOpen, setSwitcherOpen] = useState(false)
  const [switching, setSwitching] = useState(false)
  const [switchError, setSwitchError] = useState<string | null>(null)

  const loadOrganizations = useCallback(async () => {
    try {
      const data = await organizationsApi.list(false)
      setOrganizations(data.organizations)
      setActiveOrgId(data.activeOrganizationId)
    } catch {
      // Individual accounts with no org memberships simply see empty list
    }
  }, [])

  useEffect(() => {
    if (isLoading) return
    if (!user) {
      router.replace('/login')
      return
    }
    if (user.isInternalAdmin) {
      router.replace('/admin')
      return
    }
    if (!user.accountType) {
      router.replace('/onboarding')
      return
    }
    void loadOrganizations()
  }, [isLoading, user, router, loadOrganizations])

  async function handleSwitchOrganization(orgId: string) {
    if (switching || orgId === activeOrgId) {
      setSwitcherOpen(false)
      return
    }
    setSwitching(true)
    setSwitchError(null)
    try {
      await organizationsApi.switchActive(orgId)
      setActiveOrgId(orgId)
      setSwitcherOpen(false)
      await restoreSession()
      onActiveOrganizationChange?.(orgId)
    } catch (err) {
      setSwitchError(err instanceof ApiClientError ? err.message : 'Unable to switch organization.')
    } finally {
      setSwitching(false)
    }
  }

  if (isLoading || !user || user.isInternalAdmin) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#F8FAFC]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#031E49]">
          <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
          Loading workspace...
        </div>
      </div>
    )
  }

  const activeOrg =
    organizations.find((o) => o.id === activeOrgId) ?? organizations[0] ?? null
  const showOrganizationsNav =
    user.accountType === 'BUSINESS_CORPORATE' ||
    user.accountType === 'BANKING_ENTERPRISE' ||
    organizations.length > 0

  const dashboardHref =
    user.accountType === 'BANKING_ENTERPRISE'
      ? '/dashboard/enterprise'
      : user.accountType === 'BUSINESS_CORPORATE'
        ? '/dashboard/business'
        : '/dashboard/individual'

  const navItems = [
    ...(user.onboardingCompleted
      ? [{ href: dashboardHref, label: 'Dashboard', icon: LayoutDashboard }]
      : []),
    { href: '/profile', label: 'Individual Profile', icon: User },
    ...(showOrganizationsNav
      ? [
          {
            href: '/organizations',
            label:
              user.accountType === 'BANKING_ENTERPRISE'
                ? 'Enterprise Profiles'
                : 'Business Profiles',
            icon: Building2,
          },
        ]
      : []),
    ...(!user.onboardingCompleted
      ? [
          {
            href: user.onboardingRoute,
            label: 'Continue Onboarding',
            icon: ClipboardCheck,
          },
        ]
      : []),
  ]

  return (
    <div className="flex min-h-[100dvh] flex-col overflow-x-hidden bg-[#F8FAFC]">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-4">
            <Link
              href={user.onboardingCompleted ? dashboardHref : showOrganizationsNav ? '/organizations' : '/profile'}
              className="shrink-0"
            >
              <img
                src={assetUrl('/brand/nexcheck-logo-light.png')}
                alt="NexCheck"
                className="h-5 w-auto object-contain sm:h-6"
              />
            </Link>

            {showOrganizationsNav && organizations.length > 0 && (
              <div className="relative min-w-0">
                <button
                  type="button"
                  onClick={() => setSwitcherOpen((prev) => !prev)}
                  disabled={switching}
                  className="inline-flex max-w-[140px] items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2 py-1.5 text-xs font-semibold text-[#031E49] transition hover:border-slate-300 sm:max-w-[220px] sm:gap-2 sm:px-2.5"
                >
                  <Building2 className="h-3.5 w-3.5 shrink-0 text-[#0B5ED7]" />
                  <span className="truncate">{activeOrg?.legalName ?? 'Select Organization'}</span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                </button>

                {switcherOpen && (
                  <div className="absolute left-0 mt-1.5 w-64 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                    <div className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-500">
                      Switch Active Organization
                    </div>
                    <div className="max-h-56 space-y-0.5 overflow-y-auto">
                      {organizations.map((org) => {
                        const isCurrent = org.id === activeOrg?.id
                        return (
                          <button
                            key={org.id}
                            type="button"
                            onClick={() => void handleSwitchOrganization(org.id)}
                            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition ${
                              isCurrent
                                ? 'bg-[#031E49]/5 font-semibold text-[#031E49]'
                                : 'text-slate-700 hover:bg-[#F8FAFC]'
                            }`}
                          >
                            <div className="min-w-0 pr-2">
                              <div className="truncate">{org.legalName}</div>
                              <div className="text-[11px] text-slate-500">
                                {org.membership?.role ?? 'MEMBER'} · {org.verificationStatus}
                              </div>
                            </div>
                            {isCurrent && <Check className="h-3.5 w-3.5 shrink-0 text-[#00B16A]" />}
                          </button>
                        )
                      })}
                    </div>
                    <div className="mt-1 border-t border-slate-100 pt-1">
                      <Link
                        href="/organizations?create=1"
                        onClick={() => setSwitcherOpen(false)}
                        className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#0B5ED7] hover:bg-[#F8FAFC]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add New Business Profile
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-slate-600 md:inline">{user.email}</span>
            <button
              type="button"
              onClick={() => void logout().then(() => router.replace('/login'))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#031E49] transition hover:bg-[#F8FAFC]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {switchError && (
        <div className="mx-auto mt-3 w-full max-w-7xl px-4 sm:px-6">
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {switchError}
          </div>
        </div>
      )}

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-5 px-4 py-5 sm:px-6 lg:flex-row">
        <aside className="w-full shrink-0 lg:w-56">
          <nav
            aria-label="Account navigation"
            className="flex flex-row gap-1.5 overflow-x-auto rounded-xl border border-slate-200 bg-white p-2 lg:flex-col"
          >
            {navItems.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname?.startsWith(`${href}/`)
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#031E49] text-white'
                      : 'text-slate-600 hover:bg-[#F8FAFC] hover:text-[#031E49]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{label}</span>
                </Link>
              )
            })}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 space-y-4">
          <div className="border-b border-slate-200 pb-3">
            <h1 className="text-lg font-bold tracking-tight text-[#031E49]">{title}</h1>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          {children}
        </main>
      </div>
    </div>
  )
}
