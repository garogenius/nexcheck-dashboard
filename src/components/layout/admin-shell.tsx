'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import {
  Activity,
  AlertTriangle,
  Building2,
  ClipboardCheck,
  FileSearch,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LogOut,
  Settings,
  ShieldCheck,
  UserCog,
  Users,
} from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { assetUrl } from '@/lib/assets'

interface AdminShellProps {
  title: string
  subtitle?: string
  requiredPermission?: string
  children: ReactNode
}

export const ADMIN_NAV = [
  { href: '/admin', label: 'Platform Overview', icon: LayoutDashboard, permission: 'admin:dashboard:read' },
  { href: '/admin/users', label: 'Users', icon: Users, permission: 'admin:users:read' },
  {
    href: '/admin/organizations',
    label: 'Organizations',
    icon: Building2,
    permission: 'admin:orgs:read',
  },
  {
    href: '/admin/organizations?filter=PENDING_REVIEW',
    label: 'Verification Review',
    icon: ClipboardCheck,
    permission: 'admin:orgs:review',
  },
  {
    href: '/admin/administrators',
    label: 'Administrators',
    icon: UserCog,
    permission: 'admin:admins:read',
  },
  {
    href: '/admin/roles',
    label: 'Roles & Permissions',
    icon: KeyRound,
    permission: 'admin:roles:read',
  },
  {
    href: '/admin/monitoring',
    label: 'Platform Monitoring',
    icon: Activity,
    permission: 'admin:monitoring:read',
  },
  {
    href: '/admin/audit-logs',
    label: 'Audit Logs',
    icon: FileSearch,
    permission: 'admin:audit:read',
  },
  {
    href: '/admin/incidents',
    label: 'Incidents',
    icon: AlertTriangle,
    permission: 'admin:incidents:read',
  },
  {
    href: '/admin/settings',
    label: 'Platform Settings',
    icon: Settings,
    permission: 'admin:settings:read',
  },
] as const

export function AdminShell({ title, subtitle, requiredPermission, children }: AdminShellProps) {
  const router = useRouter()
  const pathname = usePathname()
  const { user, permissions, twoFactorVerified, isLoading, logout } = useAuth()
  const [currentSearch, setCurrentSearch] = useState('')

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setCurrentSearch(window.location.search)
    }
  }, [pathname])

  useEffect(() => {
    if (isLoading) return
    if (!user) {
      router.replace('/login')
      return
    }
    if (!user.isInternalAdmin) {
      router.replace(user.onboardingRoute || '/profile')
      return
    }
    if (!user.twoFactorEnabled || !twoFactorVerified) {
      router.replace('/login')
    }
  }, [isLoading, user, twoFactorVerified, router])

  if (isLoading || !user || !user.isInternalAdmin || !twoFactorVerified) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#F8FAFC]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#031E49]">
          <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
          Verifying internal administration credentials...
        </div>
      </div>
    )
  }

  const visibleNav = ADMIN_NAV.filter((item) => permissions.includes(item.permission))
  const hasPagePermission = !requiredPermission || permissions.includes(requiredPermission)

  return (
    <div className="flex min-h-[100dvh] flex-col overflow-x-hidden bg-[#F8FAFC]">
      <header className="sticky top-0 z-30 border-b border-[#061224] bg-[#031E49] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/admin" className="shrink-0">
              <img
                src={assetUrl('/brand/nexcheck-logo-dark.png')}
                alt="NexCheck"
                className="h-6 w-auto object-contain"
              />
            </Link>
            <span className="hidden h-4 w-px bg-white/20 sm:inline-block" />
            <span className="hidden text-xs font-semibold text-slate-200 sm:inline">
              NexCheck Administration Command Center
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right md:block">
              <div className="text-xs font-semibold text-white">{user.email}</div>
              <div className="text-[11px] text-[#00B16A]">{user.role.replace(/_/g, ' ')}</div>
            </div>
            <button
              type="button"
              onClick={() => void logout().then(() => router.replace('/login'))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-5 px-4 py-5 sm:px-6 lg:flex-row">
        <aside className="w-full shrink-0 lg:w-56">
          <nav
            aria-label="Administration navigation"
            className="flex flex-row gap-1.5 overflow-x-auto rounded-xl border border-slate-200 bg-white p-2 lg:flex-col"
          >
            {visibleNav.map(({ href, label, icon: Icon }) => {
              const [baseHref, queryPart] = href.split('?')
              const normalizedPath = pathname?.replace(/\/$/, '') || ''
              let active = false
              if (href === '/admin') {
                active = normalizedPath === '/admin'
              } else if (queryPart) {
                active = normalizedPath === baseHref && currentSearch.includes(queryPart)
              } else if (baseHref === '/admin/organizations') {
                active = normalizedPath === baseHref && !currentSearch.includes('filter=PENDING_REVIEW')
              } else {
                active = normalizedPath.startsWith(baseHref)
              }
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setCurrentSearch(queryPart ? `?${queryPart}` : '')}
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

          <div className="mt-3 hidden rounded-xl border border-slate-200 bg-white p-3 lg:block">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#031E49]">
              <ShieldCheck className="h-4 w-4 text-[#00B16A]" />
              MFA Session Active
            </div>
            <p className="mt-1 text-[11px] leading-snug text-slate-500">
              All administrative operations are logged and enforced by backend permissions.
            </p>
          </div>
        </aside>

        <main className="min-w-0 flex-1 space-y-4">
          <div className="border-b border-slate-200 pb-3">
            <h1 className="text-lg font-bold tracking-tight text-[#031E49]">{title}</h1>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>

          {!hasPagePermission ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-xs text-amber-900">
              Your administrator role ({user.role}) does not include permission ({requiredPermission})
              to view this module.
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  )
}
