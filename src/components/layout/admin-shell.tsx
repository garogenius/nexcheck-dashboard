'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import {
  Activity,
  AlertTriangle,
  Building2,
  ClipboardCheck,
  FileSearch,
  Key,
  KeyRound,
  LayoutDashboard,
  Loader2,
  Settings,
  ShieldCheck,
  UserCog,
  Users,
} from 'lucide-react'
import { WorkspaceShell, type WorkspaceNavItem } from '@/components/layout/workspace-shell'
import { useAuth } from '@/context/auth-context'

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
    href: '/admin/entitlements',
    label: 'Service Access',
    icon: ShieldCheck,
    permission: 'admin:entitlements:read',
  },
  {
    href: '/admin/api-keys',
    label: 'API Keys',
    icon: Key,
    permission: 'admin:api_keys:read',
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
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#F5F7FB]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#031E49]">
          <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
          Verifying internal administration credentials...
        </div>
      </div>
    )
  }

  const visibleNav = ADMIN_NAV.filter((item) => permissions.includes(item.permission))
  const hasPagePermission = !requiredPermission || permissions.includes(requiredPermission)

  const normalizedPath = pathname?.replace(/\/$/, '') || ''
  let activeId = '/admin'
  for (const item of visibleNav) {
    const [baseHref, queryPart] = item.href.split('?')
    if (item.href === '/admin' && normalizedPath === '/admin') {
      activeId = item.href
      break
    }
    if (queryPart && normalizedPath === baseHref && currentSearch.includes(queryPart)) {
      activeId = item.href
      break
    }
    if (
      baseHref === '/admin/organizations' &&
      !queryPart &&
      normalizedPath === baseHref &&
      !currentSearch.includes('filter=PENDING_REVIEW')
    ) {
      activeId = item.href
      break
    }
    if (baseHref !== '/admin' && baseHref !== '/admin/organizations' && normalizedPath.startsWith(baseHref)) {
      activeId = item.href
      break
    }
  }

  const workspaceNav: WorkspaceNavItem[] = visibleNav.map((item) => ({
    id: item.href,
    label: item.label,
    icon: item.icon,
    href: item.href,
  }))

  return (
    <WorkspaceShell
      navItems={workspaceNav}
      activeId={activeId}
      onSelectItem={(item) => {
        const queryPart = item.href?.split('?')[1]
        setCurrentSearch(queryPart ? `?${queryPart}` : '')
      }}
      title={title}
      subtitle={subtitle}
      userFullName={user.fullName || user.email}
      userRoleLabel={user.role.replace(/_/g, ' ')}
      onOpenNotifications={() => router.push('/admin/incidents')}
      onOpenSettings={() => router.push('/admin/settings')}
      onSignOut={() => void logout().then(() => router.replace('/login'))}
      promoCard={{
        title: 'MFA Session Active',
        description: 'All admin reviews & document approvals are audit-logged.',
        ctaLabel: 'Review Queue',
        ctaHref: '/admin/organizations?filter=PENDING_REVIEW',
        icon: ShieldCheck,
      }}
    >
      {!hasPagePermission ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-xs text-amber-900">
          Your administrator role ({user.role}) does not include permission ({requiredPermission})
          to view this module.
        </div>
      ) : (
        children
      )}
    </WorkspaceShell>
  )
}
