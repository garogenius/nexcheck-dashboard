'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import {
  Building2,
  ClipboardCheck,
  LayoutDashboard,
  Loader2,
  ShieldCheck,
  User,
} from 'lucide-react'
import { WorkspaceShell, type WorkspaceNavItem } from '@/components/layout/workspace-shell'
import { useAuth } from '@/context/auth-context'
import { useToast } from '@/context/toast-context'
import { ApiClientError, organizationsApi } from '@/lib/api'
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
  const toast = useToast()
  const { user, isLoading, logout, restoreSession } = useAuth()

  const [organizations, setOrganizations] = useState<OrganizationProfileData[]>([])
  const [activeOrgId, setActiveOrgId] = useState<string | null>(null)
  const [switching, setSwitching] = useState(false)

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
    if (switching || orgId === activeOrgId) return
    setSwitching(true)
    try {
      await organizationsApi.switchActive(orgId)
      setActiveOrgId(orgId)
      await restoreSession()
      onActiveOrganizationChange?.(orgId)
      toast.success('Active organization switched.')
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Unable to switch organization.')
    } finally {
      setSwitching(false)
    }
  }

  if (isLoading || !user || user.isInternalAdmin) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#F5F7FB]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#031E49]">
          <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
          Loading workspace...
        </div>
      </div>
    )
  }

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

  const navItems: WorkspaceNavItem[] = [
    ...(user.onboardingCompleted
      ? [{ id: dashboardHref, href: dashboardHref, label: 'Dashboard', icon: LayoutDashboard }]
      : []),
    { id: '/profile', href: '/profile', label: 'Individual Profile', icon: User },
    ...(showOrganizationsNav
      ? [
          {
            id: '/organizations',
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
            id: user.onboardingRoute,
            href: user.onboardingRoute,
            label: 'Continue Onboarding',
            icon: ClipboardCheck,
          },
        ]
      : []),
  ]

  const normalizedPath = pathname?.replace(/\/$/, '') || ''
  const activeId =
    navItems.find((item) => normalizedPath === item.id || normalizedPath.startsWith(`${item.id}/`))
      ?.id ?? '/profile'

  return (
    <WorkspaceShell
      navItems={navItems}
      activeId={activeId}
      title={title}
      subtitle={subtitle}
      userFullName={user.fullName || user.email}
      userRoleLabel={
        user.accountType === 'BANKING_ENTERPRISE'
          ? 'Enterprise Administrator'
          : user.accountType === 'BUSINESS_CORPORATE'
            ? 'Business Administrator'
            : 'Individual Member'
      }
      onOpenProfile={() => router.push('/profile')}
      onOpenSettings={() => router.push(dashboardHref)}
      onSignOut={() => void logout().then(() => router.replace('/login'))}
      organizations={showOrganizationsNav ? organizations : undefined}
      activeOrgId={activeOrgId}
      onSwitchOrganization={handleSwitchOrganization}
      switchingOrg={switching}
      promoCard={{
        title: 'NexCheck Trust Center',
        description: 'Manage your identity verification & business compliance documents.',
        ctaLabel: 'Open Dashboard',
        ctaHref: dashboardHref,
        icon: ShieldCheck,
      }}
    >
      {children}
    </WorkspaceShell>
  )
}
