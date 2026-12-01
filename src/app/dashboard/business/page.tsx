'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  Activity,
  AlertCircle,
  Bell,
  Building2,
  CheckCircle2,
  Code2,
  CreditCard,
  LayoutDashboard,
  Loader2,
  Plus,
  Save,
  Settings,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react'
import {
  EmptyState,
  HorizontalBreakdownChart,
  LoadingSkeleton,
  MetricCard,
  TrendBarChart,
} from '@/components/dashboard/dashboard-charts'
import {
  RoleDashboardShell,
  type DashboardNavItem,
} from '@/components/dashboard/role-dashboard-shell'
import { ImageUploadField } from '@/components/ui/image-upload-field'
import { BusinessDocumentsPanel } from '@/components/verification/business-documents-panel'
import { IdentroKycPanel } from '@/components/verification/identro-kyc-panel'
import { NexCheckWalletCard } from '@/components/wallet/nexcheck-wallet-card'
import { useAuth } from '@/context/auth-context'
import { useToast } from '@/context/toast-context'
import {
  ApiClientError,
  accountApi,
  dashboardsApi,
  organizationsApi,
} from '@/lib/api'
import type {
  ApiEnvironment,
  ApiRequestLogItem,
  BusinessDashboardData,
  DateRangeKey,
  NotificationItem,
  OrganizationMemberData,
  OrganizationProfileData,
  OrganizationRole,
} from '@/lib/types'

const BUSINESS_NAV: DashboardNavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'organization', label: 'Organization', icon: Building2 },
  { id: 'verification', label: 'Verification', icon: ShieldCheck },
  { id: 'api', label: 'API Overview', icon: Code2 },
  { id: 'developer', label: 'Developer Portal', icon: CreditCard, href: '/developer' },
  { id: 'activity', label: 'Activity', icon: Activity },
  { id: 'team', label: 'Team', icon: Users },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'settings', label: 'Settings', icon: Settings },
]

export default function BusinessDashboardPage() {
  const { user, restoreSession } = useAuth()
  const [section, setSection] = useState('overview')
  const [environment, setEnvironment] = useState<ApiEnvironment>('SANDBOX')
  const [range, setRange] = useState<DateRangeKey>('30d')

  const [organizations, setOrganizations] = useState<OrganizationProfileData[]>([])
  const [activeOrgId, setActiveOrgId] = useState<string | null>(null)
  const [switchingOrg, setSwitchingOrg] = useState(false)

  const [data, setData] = useState<BusinessDashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  // Activity table state
  const [activityItems, setActivityItems] = useState<ApiRequestLogItem[]>([])
  const [actPage, setActPage] = useState(1)
  const [actTotalPages, setActTotalPages] = useState(1)
  const [actService, setActService] = useState('')

  // Team state
  const [members, setMembers] = useState<OrganizationMemberData[]>([])
  const [newMemberEmail, setNewMemberEmail] = useState('')
  const [newMemberRole, setNewMemberRole] = useState<OrganizationRole>('DEVELOPER')

  // Notifications state
  const [notifications, setNotifications] = useState<NotificationItem[]>([])

  // Quick business settings state
  const [bizTradingName, setBizTradingName] = useState('')
  const [bizEmail, setBizEmail] = useState('')
  const [bizPhone, setBizPhone] = useState('')
  const [bizWebsite, setBizWebsite] = useState('')
  const [bizLogoUrl, setBizLogoUrl] = useState('')

  const loadWorkspace = useCallback(
    async (explicitOrgId?: string) => {
      setLoading(true)
      setError(null)
      try {
        const orgList = await organizationsApi.list(false)
        const bizOrgs = orgList.organizations.filter((o) => o.kind === 'BUSINESS_CORPORATE')
        setOrganizations(bizOrgs)
        const resolvedOrgId =
          explicitOrgId ??
          (orgList.activeOrganizationId &&
          bizOrgs.some((o) => o.id === orgList.activeOrganizationId)
            ? orgList.activeOrganizationId
            : bizOrgs[0]?.id ?? null)
        setActiveOrgId(resolvedOrgId)

        const overviewRes = await dashboardsApi.getBusinessOverview({
          organizationId: resolvedOrgId ?? undefined,
          environment,
          range,
        })
        setData(overviewRes)
        if (overviewRes.organization) {
          setBizTradingName(overviewRes.organization.tradingName ?? '')
          setBizEmail(overviewRes.organization.officialEmail)
          setBizPhone(overviewRes.organization.officialPhone)
          setBizWebsite(overviewRes.organization.website ?? '')
          setBizLogoUrl(overviewRes.organization.logoUrl ?? '')
        }
      } catch (err) {
        setError(err instanceof ApiClientError ? err.message : 'Unable to load Business Dashboard.')
      } finally {
        setLoading(false)
      }
    },
    [environment, range]
  )

  useEffect(() => {
    if (!user || user.accountType !== 'BUSINESS_CORPORATE') return
    void loadWorkspace()
  }, [user, loadWorkspace])

  useEffect(() => {
    if (!activeOrgId) return
    if (section === 'activity') {
      dashboardsApi
        .listBusinessActivity({
          organizationId: activeOrgId,
          environment,
          page: actPage,
          limit: 15,
          service: actService || undefined,
        })
        .then((res) => {
          setActivityItems(res.items)
          setActTotalPages(res.pagination.totalPages)
        })
        .catch(() => {})
    }
    if (section === 'team') {
      organizationsApi.listMembers(activeOrgId).then(setMembers).catch(() => {})
    }
    if (section === 'notifications') {
      accountApi
        .listNotifications({ organizationId: activeOrgId, limit: 30 })
        .then((res) => setNotifications(res.items))
        .catch(() => {})
    }
  }, [activeOrgId, environment, section, actPage, actService])

  async function handleSwitchBusiness(orgId: string) {
    if (switchingOrg || orgId === activeOrgId) return
    setSwitchingOrg(true)
    setError(null)
    setNotice(null)
    try {
      await organizationsApi.switchActive(orgId)
      await restoreSession()
      await loadWorkspace(orgId)
      setNotice('Active business switched. Dashboard analytics refreshed.')
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to switch business.')
    } finally {
      setSwitchingOrg(false)
    }
  }

  async function handleSaveBusinessSettings(e: FormEvent) {
    e.preventDefault()
    if (!activeOrgId || busy) return
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await organizationsApi.update(activeOrgId, {
        tradingName: bizTradingName.trim() || null,
        officialEmail: bizEmail.trim(),
        officialPhone: bizPhone.trim(),
        website: bizWebsite.trim() || null,
        logoUrl: bizLogoUrl.trim() || null,
      })
      await loadWorkspace(activeOrgId)
      setNotice('Business profile settings saved.')
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to save business settings.')
    } finally {
      setBusy(false)
    }
  }

  async function handleAddTeamMember(e: FormEvent) {
    e.preventDefault()
    if (!activeOrgId || busy) return
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await organizationsApi.addMember(activeOrgId, {
        email: newMemberEmail.trim().toLowerCase(),
        role: newMemberRole,
      })
      setNewMemberEmail('')
      const list = await organizationsApi.listMembers(activeOrgId)
      setMembers(list)
      setNotice('Team member added.')
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to add member.')
    } finally {
      setBusy(false)
    }
  }

  const org = data?.organization ?? null
  const canEditOrg = org?.membership?.role === 'OWNER' || org?.membership?.role === 'ADMIN'
  const canManageRoles = org?.membership?.role === 'OWNER'

  const sectionHeader: Record<string, { title: string; subtitle: string }> = {
    overview: {
      title: org ? `${org.legalName} — Business Overview` : 'Business Overview',
      subtitle: org
        ? `Verification: ${org.verificationStatus} · Active Environment: ${environment}`
        : 'Create or select a business profile to view live analytics.',
    },
    organization: {
      title: 'Organization Profile',
      subtitle: 'Corporate details, registration metadata, and multi-business management.',
    },
    verification: {
      title: 'Verification Analytics',
      subtitle: `Identity, document, and biometric verification performance (${environment}).`,
    },
    api: {
      title: 'API Usage Overview',
      subtitle: `Request volume, service breakdown, and response latency (${environment}).`,
    },
    activity: {
      title: 'Activity & Request Log',
      subtitle: 'Paginated API requests and organization audit events.',
    },
    team: {
      title: 'Team & Permissions',
      subtitle: 'Manage organization members and backend-enforced roles.',
    },
    notifications: {
      title: 'Notifications',
      subtitle: 'Compliance, organization, and security alerts for the active business.',
    },
    settings: {
      title: 'Business Settings',
      subtitle: 'Profile branding, contact configuration, and billing navigation foundation.',
    },
  }

  const toast = useToast()

  useEffect(() => {
    if (error) {
      toast.error(error)
      setError(null)
    }
  }, [error, toast])

  useEffect(() => {
    if (notice) {
      toast.success(notice)
      setNotice(null)
    }
  }, [notice, toast])

  return (
    <RoleDashboardShell
      expectedAccountType="BUSINESS_CORPORATE"
      portalLabel="Business Dashboard"
      navItems={BUSINESS_NAV}
      activeSection={section}
      onSelectSection={(id) => {
        setSection(id)
        setError(null)
        setNotice(null)
      }}
      title={sectionHeader[section]?.title ?? 'Business Dashboard'}
      subtitle={sectionHeader[section]?.subtitle}
      unreadNotifications={data?.notifications.unreadCount ?? 0}
      onOpenNotifications={() => setSection('notifications')}
      organizations={organizations}
      activeOrgId={activeOrgId}
      onSwitchOrganization={(id) => void handleSwitchBusiness(id)}
      switchingOrg={switchingOrg}
      environment={environment}
      onChangeEnvironment={setEnvironment}
      range={range}
      onChangeRange={setRange}
    >

      {loading && !data ? (
        <LoadingSkeleton cards={4} />
      ) : !data?.hasOrganization || !org ? (
        <EmptyState
          title="No Active Business Profile"
          description="Create your first business profile to view analytics, manage team roles, and track verification status."
          action={
            <Link
              href="/organizations?create=1"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#031E49] px-4 py-2 text-xs font-bold text-white"
            >
              <Plus className="h-3.5 w-3.5" /> Create Business Profile
            </Link>
          }
        />
      ) : (
        <>
          {section === 'overview' && (
            <div className="space-y-4">
              <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <MetricCard
                  label="API Request Volume"
                  value={data.metrics.apiRequestVolume}
                  subtext={`${environment} · ${data.range}`}
                />
                <MetricCard
                  label="API Success Rate"
                  value={`${data.metrics.apiSuccessRate}%`}
                  subtext={`Avg Latency: ${data.metrics.avgResponseTimeMs} ms`}
                  accent="emerald"
                />
                <MetricCard
                  label="Total Verifications"
                  value={data.metrics.totalVerifications}
                  subtext={`${data.metrics.successfulVerifications} passed · ${data.metrics.failedVerifications} failed`}
                  accent="blue"
                />
                <MetricCard
                  label="KYB Verification Status"
                  value={org.verificationStatus.replace(/_/g, ' ')}
                  subtext={`Role: ${org.membership?.role ?? 'MEMBER'}`}
                />
              </section>

              <NexCheckWalletCard />

              <div className="grid gap-4 lg:grid-cols-12">
                <div className="lg:col-span-8">
                  <TrendBarChart
                    title="API Request Trend"
                    subtitle={`Daily ${environment} API traffic for ${org.legalName}`}
                    data={data.dailyApiSeries}
                  />
                </div>
                <div className="lg:col-span-4">
                  <HorizontalBreakdownChart
                    title="Usage by Service"
                    items={data.apiByService.map((s) => ({
                      label: s.service.replace(/_/g, ' '),
                      count: s.total,
                      detail: `${s.avgLatencyMs}ms avg`,
                      color: '#031E49',
                    }))}
                  />
                </div>
              </div>

              <section className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <h2 className="text-sm font-bold text-[#031E49]">Recent API Activities</h2>
                  <div className="mt-3 divide-y divide-slate-100 text-xs">
                    {data.recentApiActivities.length === 0 ? (
                      <p className="py-3 text-slate-500">No API requests recorded in {environment}.</p>
                    ) : (
                      data.recentApiActivities.slice(0, 6).map((a) => (
                        <div key={a.id} className="flex items-center justify-between gap-2 py-2">
                          <div className="min-w-0">
                            <div className="truncate font-mono font-semibold text-[#031E49]">
                              {a.method} {a.endpoint}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {a.service} · HTTP {a.statusCode} · {a.responseTimeMs}ms
                            </div>
                          </div>
                          <span className={`text-[11px] font-semibold ${a.success ? 'text-[#00B16A]' : 'text-red-600'}`}>
                            {a.success ? 'OK' : 'FAIL'}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <h2 className="text-sm font-bold text-[#031E49]">Recent Business Activities</h2>
                  <div className="mt-3 divide-y divide-slate-100 text-xs">
                    {data.recentBusinessActivities.length === 0 ? (
                      <p className="py-3 text-slate-500">No recent business events.</p>
                    ) : (
                      data.recentBusinessActivities.slice(0, 6).map((a) => (
                        <div key={a.id} className="flex items-start justify-between gap-2 py-2">
                          <div>
                            <div className="font-semibold text-[#031E49]">{a.action}</div>
                            <div className="text-[11px] text-slate-500">{a.email || 'System'} · {a.outcome}</div>
                          </div>
                          <span className="shrink-0 text-[11px] text-slate-400">
                            {new Date(a.createdAt).toLocaleString()}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </section>
            </div>
          )}

          {section === 'organization' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-3">
                    {org.logoUrl ? (
                      <img src={org.logoUrl} alt={org.legalName} className="h-11 w-11 rounded-lg border border-slate-200 object-cover" />
                    ) : (
                      <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#031E49] text-[#00B16A]">
                        <Building2 className="h-5 w-5" />
                      </div>
                    )}
                    <div>
                      <h2 className="text-base font-bold text-[#031E49]">{org.legalName}</h2>
                      <p className="text-xs text-slate-500">
                        {org.registrationNumber || 'No RC'} · Verification: {org.verificationStatus}
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/organizations"
                    className="rounded-lg bg-[#031E49] px-3.5 py-2 text-xs font-bold text-white"
                  >
                    Manage All Businesses ({organizations.length})
                  </Link>
                </div>

                <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
                  <div><dt className="text-slate-500">Trading Name</dt><dd className="font-semibold text-[#031E49]">{org.tradingName || '—'}</dd></div>
                  <div><dt className="text-slate-500">Business Type</dt><dd className="font-semibold text-[#031E49]">{org.businessType || '—'}</dd></div>
                  <div><dt className="text-slate-500">Industry</dt><dd className="font-semibold text-[#031E49]">{org.industry || '—'}</dd></div>
                  <div><dt className="text-slate-500">Official Email</dt><dd className="font-semibold text-[#031E49]">{org.officialEmail}</dd></div>
                  <div><dt className="text-slate-500">Official Phone</dt><dd className="font-semibold text-[#031E49]">{org.officialPhone}</dd></div>
                  <div><dt className="text-slate-500">Country</dt><dd className="font-semibold text-[#031E49]">{org.countryOfRegistration}</dd></div>
                  <div className="sm:col-span-2 lg:col-span-3"><dt className="text-slate-500">Registered Address</dt><dd className="font-semibold text-[#031E49]">{org.registeredAddress}</dd></div>
                  {org.authorizedRepresentative && (
                    <div className="sm:col-span-2 lg:col-span-3">
                      <dt className="text-slate-500">Authorized Representative</dt>
                      <dd className="font-semibold text-[#031E49]">
                        {org.authorizedRepresentative.fullName} ({org.authorizedRepresentative.title}) — {org.authorizedRepresentative.email}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>
            </div>
          )}

          {section === 'verification' && (
            <div className="space-y-4">
              <section className="grid gap-3 sm:grid-cols-3">
                {(['IDENTITY', 'DOCUMENT', 'BIOMETRIC'] as const).map((cat) => {
                  const stats = data.verificationByCategory[cat]
                  return (
                    <MetricCard
                      key={cat}
                      label={`${cat} Verification`}
                      value={stats.total}
                      subtext={`${stats.success} passed · ${stats.pending} pending · ${stats.failed} failed`}
                    />
                  )
                })}
              </section>

              <BusinessDocumentsPanel
                organizationId={org.id}
                organizationName={org.legalName}
              />

              <IdentroKycPanel
                subjectRole="DIRECTOR"
                organizationId={org.id}
                defaultSubjectName={org.authorizedRepresentative?.fullName ?? user?.fullName ?? ''}
                title="Director & Representative Verification (NIN, BVN & Address)"
                subtitle="Verify company directors and authorized representatives live."
                onCompleted={() => void loadWorkspace(org.id)}
              />

              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Service</th>
                      <th className="px-4 py-2.5 font-semibold">Category</th>
                      <th className="px-4 py-2.5 font-semibold">Reference</th>
                      <th className="px-4 py-2.5 font-semibold">Status</th>
                      <th className="px-4 py-2.5 font-semibold">Latency</th>
                      <th className="px-4 py-2.5 font-semibold">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(data.recentVerifications ?? []).length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-4 text-slate-500">
                          No verification requests recorded in {environment}.
                        </td>
                      </tr>
                    ) : (
                      (data.recentVerifications ?? []).map((v) => (
                        <tr key={v.id}>
                          <td className="px-4 py-2.5 font-semibold text-[#031E49]">{v.serviceName}</td>
                          <td className="px-4 py-2.5 text-slate-600">{v.category}</td>
                          <td className="px-4 py-2.5 font-mono text-[11px]">{v.subjectReference}</td>
                          <td className="px-4 py-2.5 font-semibold text-[#031E49]">{v.status}</td>
                          <td className="px-4 py-2.5 text-slate-600">{v.latencyMs}ms</td>
                          <td className="px-4 py-2.5 text-slate-500">{new Date(v.createdAt).toLocaleString()}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section === 'api' && (
            <div className="space-y-4">
              <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <MetricCard label={`${environment} Requests`} value={data.metrics.apiRequestVolume} />
                <MetricCard label="Success Rate" value={`${data.metrics.apiSuccessRate}%`} accent="emerald" />
                <MetricCard label="Avg Response Time" value={`${data.metrics.avgResponseTimeMs} ms`} accent="blue" />
                <MetricCard
                  label="Sandbox vs Live"
                  value={`${data.environmentBreakdown.sandbox} / ${data.environmentBreakdown.live}`}
                  subtext="Sandbox / Live requests"
                />
              </section>

              <HorizontalBreakdownChart
                title="API Usage by Service"
                items={data.apiByService.map((s) => ({
                  label: s.service.replace(/_/g, ' '),
                  count: s.total,
                  detail: `${s.success} ok / ${s.failed} err · ${s.avgLatencyMs}ms`,
                  color: '#0B5ED7',
                }))}
              />

              <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600">
                <strong className="text-[#031E49]">Developer API Keys & Webhooks:</strong> Self-service
                API key generation and webhook management will be enabled in the upcoming Developer
                Platform feature.
              </div>
            </div>
          )}

          {section === 'activity' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3">
                <select
                  value={actService}
                  onChange={(e) => {
                    setActPage(1)
                    setActService(e.target.value)
                  }}
                  className="nex-input w-52 px-3 py-2"
                >
                  <option value="">All Services</option>
                  <option value="IDENTITY_KYC">Identity KYC</option>
                  <option value="BANK_NAME_ENQUIRY">Bank Name Enquiry</option>
                  <option value="IDEMPOTENCY_GUARD">Idempotency Guard</option>
                  <option value="BANK_DIRECTORY">Bank Directory</option>
                </select>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Endpoint</th>
                      <th className="px-4 py-2.5 font-semibold">Service</th>
                      <th className="px-4 py-2.5 font-semibold">Status</th>
                      <th className="px-4 py-2.5 font-semibold">Latency</th>
                      <th className="px-4 py-2.5 font-semibold">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activityItems.length === 0 ? (
                      <tr><td colSpan={5} className="px-4 py-4 text-slate-500">No API requests logged.</td></tr>
                    ) : (
                      activityItems.map((i) => (
                        <tr key={i.id}>
                          <td className="px-4 py-2.5 font-mono text-[11px] font-semibold text-[#031E49]">{i.method} {i.endpoint}</td>
                          <td className="px-4 py-2.5 text-slate-600">{i.service}</td>
                          <td className="px-4 py-2.5 font-semibold">{i.statusCode}</td>
                          <td className="px-4 py-2.5 text-slate-600">{i.responseTimeMs}ms</td>
                          <td className="px-4 py-2.5 text-slate-500">{new Date(i.createdAt).toLocaleString()}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              {actTotalPages > 1 && (
                <div className="flex justify-end gap-2 text-xs">
                  <button type="button" disabled={actPage <= 1} onClick={() => setActPage((p) => p - 1)} className="rounded-lg border border-slate-300 bg-white px-3 py-1 font-semibold disabled:opacity-50">Previous</button>
                  <span>Page {actPage} of {actTotalPages}</span>
                  <button type="button" disabled={actPage >= actTotalPages} onClick={() => setActPage((p) => p + 1)} className="rounded-lg border border-slate-300 bg-white px-3 py-1 font-semibold disabled:opacity-50">Next</button>
                </div>
              )}
            </div>
          )}

          {section === 'team' && (
            <div className="space-y-4">
              {canEditOrg && (
                <form onSubmit={handleAddTeamMember} className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row">
                  <input type="email" required placeholder="Registered user email address" value={newMemberEmail} onChange={(e) => setNewMemberEmail(e.target.value)} className="nex-input flex-1 px-3 py-2" />
                  <select value={newMemberRole} onChange={(e) => setNewMemberRole(e.target.value as OrganizationRole)} className="nex-input w-full px-3 py-2 sm:w-40">
                    {canManageRoles && <option value="OWNER">Owner</option>}
                    <option value="ADMIN">Admin</option>
                    <option value="DEVELOPER">Developer</option>
                    <option value="VIEWER">Viewer</option>
                  </select>
                  <button type="submit" disabled={busy} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#031E49] px-4 py-2 text-xs font-bold text-white">
                    <UserPlus className="h-3.5 w-3.5" /> Add Member
                  </button>
                </form>
              )}
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Member</th>
                      <th className="px-4 py-2.5 font-semibold">Role</th>
                      <th className="px-4 py-2.5 font-semibold">Joined</th>
                      <th className="px-4 py-2.5 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {members.map((m) => (
                      <tr key={m.id}>
                        <td className="px-4 py-2.5">
                          <div className="font-semibold text-[#031E49]">{m.user.fullName}</div>
                          <div className="text-[11px] text-slate-500">{m.user.email}</div>
                        </td>
                        <td className="px-4 py-2.5 font-semibold text-[#031E49]">{m.role}</td>
                        <td className="px-4 py-2.5 text-slate-500">{new Date(m.joinedAt).toLocaleDateString()}</td>
                        <td className="px-4 py-2.5 text-right">
                          {canEditOrg && m.user.id !== user?.id && (
                            <button
                              type="button"
                              onClick={async () => {
                                await organizationsApi.removeMember(org.id, m.id)
                                setMembers(await organizationsApi.listMembers(org.id))
                              }}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Remove
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section === 'notifications' && (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
              {notifications.length === 0 ? (
                <div className="p-6 text-xs text-slate-500">No notifications for this organization.</div>
              ) : (
                notifications.map((n) => (
                  <div key={n.id} className="p-4 text-xs">
                    <div className="font-bold text-[#031E49]">{n.title}</div>
                    <p className="mt-0.5 text-slate-600">{n.message}</p>
                    <div className="mt-1 text-[11px] text-slate-400">
                      {n.category} · {new Date(n.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {section === 'settings' && (
            <div className="space-y-4">
              <form onSubmit={handleSaveBusinessSettings} className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-bold text-[#031E49]">Business Profile Settings</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input type="text" placeholder="Trading Name" value={bizTradingName} onChange={(e) => setBizTradingName(e.target.value)} disabled={!canEditOrg} className="nex-input px-3 py-2" />
                  <input type="email" placeholder="Official Email" value={bizEmail} onChange={(e) => setBizEmail(e.target.value)} disabled={!canEditOrg} className="nex-input px-3 py-2" />
                  <input type="tel" placeholder="Official Phone" value={bizPhone} onChange={(e) => setBizPhone(e.target.value)} disabled={!canEditOrg} className="nex-input px-3 py-2" />
                  <input type="url" placeholder="Website" value={bizWebsite} onChange={(e) => setBizWebsite(e.target.value)} disabled={!canEditOrg} className="nex-input px-3 py-2" />
                  <div className="sm:col-span-2">
                    <ImageUploadField
                      id="biz-settings-logo"
                      label="Business Logo"
                      purpose="ORGANIZATION_LOGO"
                      value={bizLogoUrl}
                      onChange={setBizLogoUrl}
                      disabled={!canEditOrg}
                    />
                  </div>
                </div>
                {canEditOrg && (
                  <div className="flex justify-end">
                    <button type="submit" disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg bg-[#031E49] px-4 py-2 text-xs font-bold text-white">
                      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Save Settings
                    </button>
                  </div>
                )}
              </form>

              <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs">
                <div className="flex items-center gap-2 font-bold text-[#031E49]">
                  <CreditCard className="h-4 w-4 text-[#0B5ED7]" /> Billing & Plan Foundation
                </div>
                <p className="mt-1 text-slate-600">
                  Subscription metering, invoice history, and wallet funding will be activated in the
                  Billing feature. Current organization status: <strong>{org.status}</strong>.
                </p>
              </div>
            </div>
          )}
        </>
      )}
    </RoleDashboardShell>
  )
}
