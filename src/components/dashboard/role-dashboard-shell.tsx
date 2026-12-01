'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import {
  Bell,
  Building2,
  Check,
  ChevronDown,
  Loader2,
  LogOut,
  Plus,
  type LucideIcon,
} from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { assetUrl } from '@/lib/assets'
import type {
  AccountType,
  ApiEnvironment,
  DateRangeKey,
  OrganizationProfileData,
} from '@/lib/types'

export interface DashboardNavItem {
  id: string
  label: string
  icon: LucideIcon
}

interface RoleDashboardShellProps {
  expectedAccountType: AccountType
  portalLabel: string
  navItems: DashboardNavItem[]
  activeSection: string
  onSelectSection: (sectionId: string) => void
  title: string
  subtitle?: string
  unreadNotifications?: number
  onOpenNotifications?: () => void
  // Optional Business/Enterprise organization & environment controls
  organizations?: OrganizationProfileData[]
  activeOrgId?: string | null
  onSwitchOrganization?: (orgId: string) => void
  switchingOrg?: boolean
  environment?: ApiEnvironment
  onChangeEnvironment?: (env: ApiEnvironment) => void
  range?: DateRangeKey
  onChangeRange?: (range: DateRangeKey) => void
  children: ReactNode
}

export function RoleDashboardShell({
  expectedAccountType,
  portalLabel,
  navItems,
  activeSection,
  onSelectSection,
  title,
  subtitle,
  unreadNotifications = 0,
  onOpenNotifications,
  organizations,
  activeOrgId,
  onSwitchOrganization,
  switchingOrg = false,
  environment,
  onChangeEnvironment,
  range,
  onChangeRange,
  children,
}: RoleDashboardShellProps) {
  const router = useRouter()
  const { user, isLoading, logout } = useAuth()
  const [switcherOpen, setSwitcherOpen] = useState(false)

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
    if (user.accountType !== expectedAccountType) {
      router.replace(user.onboardingRoute)
    }
  }, [isLoading, user, expectedAccountType, router])

  if (isLoading || !user || user.isInternalAdmin || user.accountType !== expectedAccountType) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#F8FAFC]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#031E49]">
          <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
          Loading {portalLabel}...
        </div>
      </div>
    )
  }

  const activeOrg =
    organizations?.find((o) => o.id === activeOrgId) ?? organizations?.[0] ?? null

  return (
    <div className="flex min-h-[100dvh] flex-col overflow-x-hidden bg-[#F8FAFC]">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => onSelectSection(navItems[0]?.id ?? 'overview')}
              className="shrink-0"
              aria-label="NexCheck Dashboard Home"
            >
              <img
                src={assetUrl('/brand/nexcheck-logo-light.png')}
                alt="NexCheck"
                className="h-5 w-auto object-contain sm:h-6"
              />
            </button>
            <span className="hidden h-4 w-px bg-slate-200 md:inline-block" />
            <span className="hidden text-xs font-semibold text-slate-600 md:inline">
              {portalLabel}
            </span>

            {/* Active Business / Institution Switcher */}
            {organizations && organizations.length > 0 && onSwitchOrganization && (
              <div className="relative min-w-0">
                <button
                  type="button"
                  onClick={() => setSwitcherOpen((prev) => !prev)}
                  disabled={switchingOrg}
                  className="inline-flex max-w-[140px] items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2 py-1.5 text-xs font-semibold text-[#031E49] transition hover:border-slate-300 sm:max-w-[230px] sm:gap-2 sm:px-2.5"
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
                            onClick={() => {
                              setSwitcherOpen(false)
                              onSwitchOrganization(org.id)
                            }}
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
                    {expectedAccountType === 'BUSINESS_CORPORATE' && (
                      <div className="mt-1 border-t border-slate-100 pt-1">
                        <Link
                          href="/organizations?create=1"
                          onClick={() => setSwitcherOpen(false)}
                          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#0B5ED7] hover:bg-[#F8FAFC]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Create New Business Profile
                        </Link>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Header Controls */}
          <div className="flex shrink-0 items-center gap-2">
            {environment && onChangeEnvironment && (
              <div className="hidden items-center rounded-lg border border-slate-200 bg-[#F8FAFC] p-0.5 sm:flex">
                {(['SANDBOX', 'LIVE'] as const).map((envOption) => (
                  <button
                    key={envOption}
                    type="button"
                    onClick={() => onChangeEnvironment(envOption)}
                    className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                      environment === envOption
                        ? envOption === 'LIVE'
                          ? 'bg-[#00B16A] text-white'
                          : 'bg-[#031E49] text-white'
                        : 'text-slate-600 hover:text-[#031E49]'
                    }`}
                  >
                    {envOption === 'SANDBOX' ? 'Sandbox' : 'Live'}
                  </button>
                ))}
              </div>
            )}

            {onOpenNotifications && (
              <button
                type="button"
                onClick={onOpenNotifications}
                aria-label="Open notifications"
                className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#031E49] transition hover:bg-[#F8FAFC]"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifications > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#00B16A] px-1 text-[10px] font-bold text-white">
                    {unreadNotifications}
                  </span>
                )}
              </button>
            )}

            <span className="hidden max-w-[160px] truncate text-xs text-slate-600 lg:inline">
              {user.email}
            </span>

            <button
              type="button"
              onClick={() => void logout().then(() => router.replace('/login'))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#031E49] transition hover:bg-[#F8FAFC]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area: Sidebar + Workspace */}
      <div className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-5 px-3 py-5 sm:px-6 lg:flex-row">
        <aside className="w-full shrink-0 lg:w-56">
          <nav
            aria-label={`${portalLabel} navigation`}
            className="flex flex-row gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-2 lg:sticky lg:top-16 lg:flex-col"
          >
            {navItems.map(({ id, label, icon: Icon }) => {
              const active = activeSection === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectSection(id)}
                  className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold transition ${
                    active
                      ? 'bg-[#031E49] text-white'
                      : 'text-slate-600 hover:bg-[#F8FAFC] hover:text-[#031E49]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="whitespace-nowrap">{label}</span>
                </button>
              )
            })}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 pb-3">
            <div>
              <h1 className="text-lg font-bold tracking-tight text-[#031E49]">{title}</h1>
              {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {environment && onChangeEnvironment && (
                <div className="flex items-center rounded-lg border border-slate-200 bg-white p-0.5 sm:hidden">
                  {(['SANDBOX', 'LIVE'] as const).map((envOption) => (
                    <button
                      key={envOption}
                      type="button"
                      onClick={() => onChangeEnvironment(envOption)}
                      className={`rounded-md px-2 py-1 text-[11px] font-semibold ${
                        environment === envOption
                          ? envOption === 'LIVE'
                            ? 'bg-[#00B16A] text-white'
                            : 'bg-[#031E49] text-white'
                          : 'text-slate-600'
                      }`}
                    >
                      {envOption === 'SANDBOX' ? 'Sandbox' : 'Live'}
                    </button>
                  ))}
                </div>
              )}

              {range && onChangeRange && (
                <select
                  aria-label="Date range filter"
                  value={range}
                  onChange={(e) => onChangeRange(e.target.value as DateRangeKey)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#031E49]"
                >
                  <option value="7d">Last 7 days</option>
                  <option value="30d">Last 30 days</option>
                  <option value="90d">Last 90 days</option>
                </select>
              )}
            </div>
          </div>

          {children}
        </main>
      </div>
    </div>
  )
}
