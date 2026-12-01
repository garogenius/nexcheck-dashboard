'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Bell,
  Building2,
  Check,
  ChevronDown,
  LogOut,
  Menu,
  Plus,
  Rocket,
  Search,
  Settings,
  User as UserIcon,
  X,
  type LucideIcon,
} from 'lucide-react'
import { assetUrl } from '@/lib/assets'
import type { ApiEnvironment, DateRangeKey, OrganizationProfileData } from '@/lib/types'

export interface WorkspaceNavItem {
  id: string
  label: string
  icon: LucideIcon
  href?: string
  hasChevron?: boolean
}

export interface WorkspacePromoCard {
  title: string
  description: string
  ctaLabel: string
  ctaHref?: string
  onCtaClick?: () => void
  icon?: LucideIcon
}

interface WorkspaceShellProps {
  navItems: WorkspaceNavItem[]
  activeId: string
  onSelectItem?: (item: WorkspaceNavItem) => void
  title: string
  subtitle?: string
  userFullName: string
  userRoleLabel: string
  userAvatarUrl?: string | null
  unreadNotifications?: number
  onOpenNotifications?: () => void
  onOpenProfile?: () => void
  onOpenSettings?: () => void
  onSignOut: () => void
  promoCard?: WorkspacePromoCard
  // Optional Business/Enterprise controls
  organizations?: OrganizationProfileData[]
  activeOrgId?: string | null
  onSwitchOrganization?: (orgId: string) => void
  switchingOrg?: boolean
  environment?: ApiEnvironment
  onChangeEnvironment?: (env: ApiEnvironment) => void
  range?: DateRangeKey
  onChangeRange?: (range: DateRangeKey) => void
  headerActions?: ReactNode
  children: ReactNode
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'NX'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function WorkspaceShell({
  navItems,
  activeId,
  onSelectItem,
  title,
  subtitle,
  userFullName,
  userRoleLabel,
  userAvatarUrl,
  unreadNotifications = 0,
  onOpenNotifications,
  onOpenProfile,
  onOpenSettings,
  onSignOut,
  promoCard,
  organizations,
  activeOrgId,
  onSwitchOrganization,
  switchingOrg = false,
  environment,
  onChangeEnvironment,
  range,
  onChangeRange,
  headerActions,
  children,
}: WorkspaceShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [switcherOpen, setSwitcherOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [globalSearch, setGlobalSearch] = useState('')
  const [searchFocused, setSearchFocused] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const activeOrg =
    organizations?.find((o) => o.id === activeOrgId) ?? organizations?.[0] ?? null

  const filteredNav = globalSearch.trim()
    ? navItems.filter((n) => n.label.toLowerCase().includes(globalSearch.trim().toLowerCase()))
    : []

  const PromoIcon = promoCard?.icon ?? Rocket

  const sidebarContent = (
    <div className="flex h-full flex-col bg-gradient-to-b from-[#071A3E] via-[#051533] to-[#030E24] text-white">
      {/* Top Brand Wordmark */}
      <div className="flex h-16 shrink-0 items-center justify-between px-5">
        <Link
          href={navItems[0]?.href ?? '#'}
          onClick={(e) => {
            if (!navItems[0]?.href) {
              e.preventDefault()
              if (navItems[0]) onSelectItem?.(navItems[0])
            }
            setMobileMenuOpen(false)
          }}
          className="flex items-center gap-2.5"
        >
          <img
            src={assetUrl('/brand/nexcheck-logo-dark.png')}
            alt="NexCheck"
            className="h-7 w-auto object-contain"
          />
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close sidebar"
          className="rounded-lg p-1 text-slate-300 hover:bg-white/10 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav
        aria-label="Workspace navigation"
        className="flex-1 space-y-1 overflow-y-auto px-3 py-2"
      >
        {navItems.map((item) => {
          const Icon = item.icon
          const active = item.id === activeId
          const itemClass = `group flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-[13px] font-medium transition ${
            active
              ? 'bg-[#103068] text-white font-semibold shadow-sm'
              : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
          }`
          const iconClass = `h-[18px] w-[18px] shrink-0 transition ${
            active ? 'text-[#00B16A]' : 'text-slate-400 group-hover:text-slate-200'
          }`

          if (item.href) {
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => {
                  onSelectItem?.(item)
                  setMobileMenuOpen(false)
                }}
                className={itemClass}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Icon className={iconClass} />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.hasChevron && (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                )}
              </Link>
            )
          }

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectItem?.(item)
                setMobileMenuOpen(false)
              }}
              className={itemClass}
            >
              <span className="flex min-w-0 items-center gap-3">
                <Icon className={iconClass} />
                <span className="truncate">{item.label}</span>
              </span>
              {item.hasChevron && (
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              )}
            </button>
          )
        })}
      </nav>

      {/* Bottom Accent Action Card */}
      {promoCard && (
        <div className="shrink-0 p-3.5">
          <div className="rounded-xl border border-white/10 bg-gradient-to-br from-[#0F2A56] via-[#0B3252] to-[#08544B] p-3.5">
            <div className="flex items-start gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#00B16A]/20 text-[#00B16A]">
                <PromoIcon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white">{promoCard.title}</div>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-300">
                  {promoCard.description}
                </p>
              </div>
            </div>
            {promoCard.ctaHref ? (
              <Link
                href={promoCard.ctaHref}
                onClick={() => setMobileMenuOpen(false)}
                className="mt-3 flex w-full items-center justify-center rounded-lg bg-[#00B16A] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#00995b]"
              >
                {promoCard.ctaLabel}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  promoCard.onCtaClick?.()
                  setMobileMenuOpen(false)
                }}
                className="mt-3 flex w-full items-center justify-center rounded-lg bg-[#00B16A] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#00995b]"
              >
                {promoCard.ctaLabel}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-[#F5F7FB]">
      {/* Desktop Fixed Dark Navy Sidebar (Never Scrolls with Content) */}
      <aside className="hidden h-full w-[236px] shrink-0 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#031E49]/50 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 h-full w-[250px] shadow-2xl">{sidebarContent}</aside>
        </div>
      )}

      {/* Right Workspace Column (Fixed Header + Independently Scrollable Content) */}
      <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
        {/* Crisp White Fixed Top Header */}
        <header className="z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 bg-white px-4 sm:px-6">
          {/* Left: Mobile Menu Trigger + Global Search Input */}
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F3F5F9] text-[#031E49] hover:bg-slate-200/70 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="relative w-full max-w-[380px]">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={globalSearch}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 160)}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search anything... (Ctrl + K)"
                className="w-full rounded-xl bg-[#F3F5F9] py-2.5 pl-10 pr-4 text-xs text-[#031E49] placeholder:text-slate-400 transition focus:bg-[#ECEFF5] focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/20"
              />
              {searchFocused && filteredNav.length > 0 && (
                <div className="absolute left-0 right-0 top-full z-40 mt-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                  <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    Jump to module
                  </div>
                  {filteredNav.map((item) => {
                    const Icon = item.icon
                    return item.href ? (
                      <Link
                        key={item.id}
                        href={item.href}
                        onClick={() => {
                          onSelectItem?.(item)
                          setGlobalSearch('')
                        }}
                        className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#031E49] hover:bg-[#F3F5F9]"
                      >
                        <Icon className="h-3.5 w-3.5 text-[#00B16A]" />
                        {item.label}
                      </Link>
                    ) : (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectItem?.(item)
                          setGlobalSearch('')
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#031E49] hover:bg-[#F3F5F9]"
                      >
                        <Icon className="h-3.5 w-3.5 text-[#00B16A]" />
                        {item.label}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right: Org Switcher + Env Toggle + Notification Bell + Profile Dropdown */}
          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            {organizations && organizations.length > 0 && onSwitchOrganization && (
              <div className="relative hidden md:block">
                <button
                  type="button"
                  disabled={switchingOrg}
                  onClick={() => setSwitcherOpen((prev) => !prev)}
                  className="inline-flex max-w-[200px] items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#031E49] transition hover:border-slate-300"
                >
                  <Building2 className="h-3.5 w-3.5 shrink-0 text-[#0B5ED7]" />
                  <span className="truncate">{activeOrg?.legalName ?? 'Select Organization'}</span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                </button>

                {switcherOpen && (
                  <div className="absolute right-0 mt-1.5 w-64 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                    <div className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-500">
                      Switch Active Organization
                    </div>
                    <div className="max-h-56 space-y-0.5 overflow-y-auto">
                      {organizations.map((org) => {
                        const current = org.id === activeOrg?.id
                        return (
                          <button
                            key={org.id}
                            type="button"
                            onClick={() => {
                              setSwitcherOpen(false)
                              onSwitchOrganization(org.id)
                            }}
                            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition ${
                              current
                                ? 'bg-[#031E49]/5 font-semibold text-[#031E49]'
                                : 'text-slate-700 hover:bg-[#F8FAFC]'
                            }`}
                          >
                            <div className="min-w-0 pr-2">
                              <div className="truncate">{org.legalName}</div>
                              <div className="text-[10px] text-slate-500">
                                {org.membership?.role ?? 'MEMBER'} · {org.verificationStatus}
                              </div>
                            </div>
                            {current && <Check className="h-3.5 w-3.5 shrink-0 text-[#00B16A]" />}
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
                        Add New Organization
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}

            {environment && onChangeEnvironment && (
              <div className="hidden items-center rounded-xl border border-slate-200 bg-[#F3F5F9] p-0.5 text-[11px] font-semibold sm:inline-flex">
                <button
                  type="button"
                  onClick={() => onChangeEnvironment('SANDBOX')}
                  className={`rounded-lg px-2.5 py-1.5 transition ${
                    environment === 'SANDBOX'
                      ? 'bg-[#031E49] text-white'
                      : 'text-slate-600 hover:text-[#031E49]'
                  }`}
                >
                  Sandbox
                </button>
                <button
                  type="button"
                  onClick={() => onChangeEnvironment('LIVE')}
                  className={`rounded-lg px-2.5 py-1.5 transition ${
                    environment === 'LIVE'
                      ? 'bg-[#00B16A] text-white'
                      : 'text-slate-600 hover:text-[#031E49]'
                  }`}
                >
                  Live
                </button>
              </div>
            )}

            {/* Notification Bell with Red Unread Circle */}
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label="Open notifications"
              className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F3F5F9] text-[#031E49] transition hover:bg-slate-200/80"
            >
              <Bell className="h-[18px] w-[18px]" />
              {unreadNotifications > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                  {unreadNotifications > 9 ? '9+' : unreadNotifications}
                </span>
              )}
            </button>

            {/* Profile Avatar + Full Name + Role + Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className="flex items-center gap-2.5 rounded-xl py-1 pl-1 pr-2 transition hover:bg-[#F3F5F9]"
              >
                {userAvatarUrl ? (
                  <img
                    src={userAvatarUrl}
                    alt={userFullName}
                    className="h-9 w-9 rounded-full border border-slate-200 object-cover"
                  />
                ) : (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#031E49] text-xs font-bold text-white">
                    {getInitials(userFullName)}
                  </div>
                )}
                <div className="hidden text-left sm:block">
                  <div className="max-w-[140px] truncate text-xs font-bold text-[#031E49]">
                    {userFullName}
                  </div>
                  <div className="max-w-[140px] truncate text-[11px] text-slate-500">
                    {userRoleLabel}
                  </div>
                </div>
                <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 sm:block" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                  <div className="border-b border-slate-100 px-2.5 py-2 sm:hidden">
                    <div className="truncate text-xs font-bold text-[#031E49]">{userFullName}</div>
                    <div className="truncate text-[11px] text-slate-500">{userRoleLabel}</div>
                  </div>
                  {onOpenProfile && (
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false)
                        onOpenProfile()
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-[#F3F5F9]"
                    >
                      <UserIcon className="h-3.5 w-3.5 text-slate-500" />
                      My Profile
                    </button>
                  )}
                  {onOpenSettings && (
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false)
                        onOpenSettings()
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-[#F3F5F9]"
                    >
                      <Settings className="h-3.5 w-3.5 text-slate-500" />
                      Settings
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false)
                      onSignOut()
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Mobile Org Switcher + Env Bar when applicable */}
        {organizations && organizations.length > 0 && onSwitchOrganization && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-white px-4 py-2 md:hidden">
            <select
              value={activeOrg?.id ?? ''}
              onChange={(e) => onSwitchOrganization(e.target.value)}
              disabled={switchingOrg}
              className="max-w-[65%] rounded-lg border border-slate-200 bg-[#F3F5F9] px-2.5 py-1.5 text-xs font-semibold text-[#031E49]"
            >
              {organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.legalName}
                </option>
              ))}
            </select>
            {environment && onChangeEnvironment && (
              <div className="inline-flex rounded-lg border border-slate-200 bg-[#F3F5F9] p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => onChangeEnvironment('SANDBOX')}
                  className={`rounded-md px-2 py-1 ${
                    environment === 'SANDBOX' ? 'bg-[#031E49] text-white' : 'text-slate-600'
                  }`}
                >
                  Sandbox
                </button>
                <button
                  type="button"
                  onClick={() => onChangeEnvironment('LIVE')}
                  className={`rounded-md px-2 py-1 ${
                    environment === 'LIVE' ? 'bg-[#00B16A] text-white' : 'text-slate-600'
                  }`}
                >
                  Live
                </button>
              </div>
            )}
          </div>
        )}

        {/* Independently Scrollable Main Workspace Canvas */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden">
          <main className="mx-auto w-full max-w-[1380px] space-y-5 p-4 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-lg font-bold tracking-tight text-[#031E49] sm:text-xl">
                  {title}
                </h1>
                {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {range && onChangeRange && (
                  <select
                    aria-label="Date range"
                    value={range}
                    onChange={(e) => onChangeRange(e.target.value as DateRangeKey)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#031E49] shadow-2xs focus:border-[#0B5ED7] focus:outline-none"
                  >
                    <option value="7d">Last 7 days</option>
                    <option value="30d">Last 30 days</option>
                    <option value="90d">Last 90 days</option>
                  </select>
                )}
                {headerActions}
              </div>
            </div>

            {children}
          </main>
        </div>
      </div>
    </div>
  )
}
