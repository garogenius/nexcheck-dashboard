'use client'

import { useRouter } from 'next/navigation'
import { useEffect, type ReactNode } from 'react'
import { Loader2, Rocket, ShieldCheck, type LucideIcon } from 'lucide-react'
import {
  WorkspaceShell,
  type WorkspaceNavItem,
  type WorkspacePromoCard,
} from '@/components/layout/workspace-shell'
import { useAuth } from '@/context/auth-context'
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
  href?: string
  hasChevron?: boolean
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
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#F5F7FB]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#031E49]">
          <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
          Loading {portalLabel}...
        </div>
      </div>
    )
  }

  const workspaceNav: WorkspaceNavItem[] = navItems.map((item) => ({
    id: item.id,
    label: item.label,
    icon: item.icon,
    href: item.href,
    hasChevron: item.hasChevron,
  }))

  const roleLabel =
    expectedAccountType === 'BANKING_ENTERPRISE'
      ? 'Enterprise Administrator'
      : expectedAccountType === 'BUSINESS_CORPORATE'
        ? 'Business Administrator'
        : 'Individual Member'

  const promoCard: WorkspacePromoCard =
    expectedAccountType === 'INDIVIDUAL'
      ? {
          title: 'Verify Your Identity',
          description: 'Complete NIN, BVN & address verification for instant trust.',
          ctaLabel: 'Open Identity Center',
          onCtaClick: () => onSelectSection('identity'),
          icon: ShieldCheck,
        }
      : {
          title: 'Developer Portal & Keys',
          description: 'Manage scoped API credentials and request restricted service access.',
          ctaLabel: 'Open Developer Portal',
          ctaHref: '/developer',
          icon: Rocket,
        }

  return (
    <WorkspaceShell
      navItems={workspaceNav}
      activeId={activeSection}
      onSelectItem={(item) => onSelectSection(item.id)}
      title={title}
      subtitle={subtitle}
      userFullName={user.fullName || user.email}
      userRoleLabel={roleLabel}
      unreadNotifications={unreadNotifications}
      onOpenNotifications={onOpenNotifications ?? (() => onSelectSection('notifications'))}
      onOpenProfile={() => router.push('/profile')}
      onOpenSettings={() => onSelectSection('settings')}
      onSignOut={() => void logout().then(() => router.replace('/login'))}
      promoCard={promoCard}
      organizations={organizations}
      activeOrgId={activeOrgId}
      onSwitchOrganization={onSwitchOrganization}
      switchingOrg={switchingOrg}
      environment={environment}
      onChangeEnvironment={onChangeEnvironment}
      range={range}
      onChangeRange={onChangeRange}
    >
      {children}
    </WorkspaceShell>
  )
}
