'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Code2,
  FileSearch,
  Fingerprint,
  Landmark,
  LayoutDashboard,
  Loader2,
  Save,
  Settings,
  ShieldAlert,
  ShieldCheck,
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
  dashboardsApi,
  organizationsApi,
} from '@/lib/api'
import type {
  ApiEnvironment,
  DateRangeKey,
  EnterpriseDashboardData,
  OrganizationMemberData,
  OrganizationProfileData,
} from '@/lib/types'

const ENTERPRISE_NAV: DashboardNavItem[] = [
  { id: 'overview', label: 'Executive Overview', icon: LayoutDashboard },
  { id: 'identity', label: 'Identity Operations', icon: Fingerprint },
  { id: 'security', label: 'Transaction Security', icon: ShieldAlert },
  { id: 'banking', label: 'Banking Intelligence', icon: Landmark },
  { id: 'api', label: 'API Overview', icon: Code2 },
  { id: 'developer', label: 'Developer Portal', icon: Code2, href: '/developer' },
  { id: 'compliance', label: 'Security & Compliance', icon: ShieldCheck },
  { id: 'team', label: 'Team Management', icon: Users },
  { id: 'audit', label: 'Audit Activity', icon: FileSearch },
  { id: 'settings', label: 'Settings', icon: Settings },
]

export default function EnterpriseDashboardPage() {
  const { user, restoreSession } = useAuth()
  const [section, setSection] = useState('overview')
  const [environment, setEnvironment] = useState<ApiEnvironment>('SANDBOX')
  const [range, setRange] = useState<DateRangeKey>('30d')

  const [institutions, setInstitutions] = useState<OrganizationProfileData[]>([])
  const [activeOrgId, setActiveOrgId] = useState<string | null>(null)
  const [data, setData] = useState<EnterpriseDashboardData | null>(null)
  const [members, setMembers] = useState<OrganizationMemberData[]>([])
  const [auditRows, setAuditRows] = useState<
    Array<{
      id: string
      action: string
      severity: string
      outcome: string
      email: string | null
      ipAddress: string | null
      reason: string | null
      createdAt: string
    }>
  >([])
  const [auditPage, setAuditPage] = useState(1)
  const [auditTotalPages, setAuditTotalPages] = useState(1)

  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [logoUrl, setLogoUrl] = useState('')
  const [officialEmail, setOfficialEmail] = useState('')
  const [officialPhone, setOfficialPhone] = useState('')

  const loadWorkspace = useCallback(
    async (explicitOrgId?: string) => {
      setLoading(true)
      setError(null)
      try {
        const list = await organizationsApi.list(false)
        const entOrgs = list.organizations.filter((o) => o.kind === 'BANKING_ENTERPRISE')
        setInstitutions(entOrgs)
        const resolvedId =
          explicitOrgId ??
          (list.activeOrganizationId && entOrgs.some((o) => o.id === list.activeOrganizationId)
            ? list.activeOrganizationId
            : entOrgs[0]?.id ?? null)
        setActiveOrgId(resolvedId)

        const ov = await dashboardsApi.getEnterpriseOverview({
          organizationId: resolvedId ?? undefined,
          environment,
          range,
        })
        setData(ov)
        if (ov.institution) {
          setLogoUrl(ov.institution.logoUrl ?? '')
          setOfficialEmail(ov.institution.officialEmail)
          setOfficialPhone(ov.institution.officialPhone)
        }
      } catch (err) {
        setError(
          err instanceof ApiClientError ? err.message : 'Unable to load Enterprise Command Center.'
        )
      } finally {
        setLoading(false)
      }
    },
    [environment, range]
  )

  useEffect(() => {
    if (!user || user.accountType !== 'BANKING_ENTERPRISE') return
    void loadWorkspace()
  }, [user, loadWorkspace])

  useEffect(() => {
    if (!activeOrgId) return
    if (section === 'team') {
      organizationsApi.listMembers(activeOrgId).then(setMembers).catch(() => {})
    }
    if (section === 'audit') {
      dashboardsApi
        .listEnterpriseAudit({ organizationId: activeOrgId, page: auditPage, limit: 15 })
        .then((res) => {
          setAuditRows(res.items)
          setAuditTotalPages(res.pagination.totalPages)
        })
        .catch(() => {})
    }
  }, [activeOrgId, section, auditPage])

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault()
    if (!activeOrgId || busy) return
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await organizationsApi.update(activeOrgId, {
        officialEmail: officialEmail.trim(),
        officialPhone: officialPhone.trim(),
        logoUrl: logoUrl.trim() || null,
      })
      await loadWorkspace(activeOrgId)
      setNotice('Institutional profile settings updated.')
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to update institution settings.')
    } finally {
      setBusy(false)
    }
  }

  const inst = data?.institution ?? null

  const titles: Record<string, { title: string; subtitle: string }> = {
    overview: {
      title: inst ? `${inst.legalName} — Executive Overview` : 'Executive Overview',
      subtitle: inst
        ? `Verification: ${inst.verificationStatus} · Environment: ${environment} · Mandatory 2FA Active`
        : 'Institutional command center for Banking & Enterprise operations.',
    },
    identity: { title: 'Identity Operations', subtitle: 'Institutional KYC volume, success/failure rates, and pending reviews.' },
    security: { title: 'Transaction Security', subtitle: 'Idempotency guard, duplicate prevention, payload integrity, and fraud scoring.' },
    banking: { title: 'Banking Intelligence', subtitle: 'Bank directory health, account name enquiry volume, and fuzzy match scores.' },
    api: { title: 'API Overview', subtitle: `Institutional API throughput by service (${environment}).` },
    compliance: { title: 'Security & Compliance', subtitle: 'Regulatory profile, compliance & technical contacts, and governance controls.' },
    team: { title: 'Team Management', subtitle: 'Authorized institutional members and permission roles.' },
    audit: { title: 'Audit Activity', subtitle: 'Immutable institutional authentication and authorization audit logs.' },
    settings: { title: 'Institutional Settings', subtitle: 'Logo branding and official institutional contact information.' },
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
      expectedAccountType="BANKING_ENTERPRISE"
      portalLabel="Banking / Enterprise Command Center"
      navItems={ENTERPRISE_NAV}
      activeSection={section}
      onSelectSection={(id) => {
        setSection(id)
        setError(null)
        setNotice(null)
      }}
      title={titles[section]?.title ?? 'Enterprise Command Center'}
      subtitle={titles[section]?.subtitle}
      unreadNotifications={data?.notifications?.unreadCount ?? 0}
      onOpenNotifications={() => setSection('compliance')}
      organizations={institutions}
      activeOrgId={activeOrgId}
      onSwitchOrganization={async (id) => {
        await organizationsApi.switchActive(id)
        await restoreSession()
        await loadWorkspace(id)
      }}
      environment={environment}
      onChangeEnvironment={setEnvironment}
      range={range}
      onChangeRange={setRange}
    >

      {loading && !data ? (
        <LoadingSkeleton cards={4} />
      ) : !data?.hasOrganization || !inst || !data.metrics ? (
        <EmptyState
          title="Institutional Profile Pending"
          description="Complete Banking / Enterprise onboarding to unlock executive telemetry."
          action={
            <Link href="/onboarding/enterprise" className="rounded-lg bg-[#031E49] px-4 py-2 text-xs font-bold text-white">
              Complete Institutional Onboarding
            </Link>
          }
        />
      ) : (
        <>
          {section === 'overview' && (
            <div className="space-y-4">
              <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <MetricCard label="Total API Requests" value={data.metrics.totalApiRequests} subtext={`Availability: ${data.metrics.apiAvailability}%`} />
                <MetricCard label="Identity Verifications" value={data.metrics.totalIdentityVerifications} subtext={`Success Rate: ${data.identityOperations?.successRate ?? 0}%`} accent="blue" />
                <MetricCard label="Name Enquiries" value={data.metrics.accountNameEnquiryRequests} subtext={`Avg Match: ${data.bankingIntelligence?.avgMatchScore ?? 0}%`} />
                <MetricCard label="Idempotency Ops" value={data.metrics.idempotencyOperations} subtext={`${data.transactionSecurity?.duplicatesPrevented ?? 0} duplicates blocked`} accent="emerald" />
                <MetricCard label="Fraud Scoring Ops" value={data.metrics.fraudScoringRequests} />
                <MetricCard label="Blocked / Flagged" value={data.metrics.blockedOrFlaggedTransactions} accent="red" />
                <MetricCard label="API Success Rate" value={`${data.metrics.apiSuccessRate}%`} accent="emerald" />
                <MetricCard label="Avg Response Time" value={`${data.metrics.avgResponseTimeMs} ms`} />
              </section>

              <NexCheckWalletCard />

              <TrendBarChart
                title="Institutional API Traffic Trend"
                subtitle={`Daily ${environment} API telemetry for ${inst.legalName}`}
                data={data.apiOverview?.dailySeries ?? []}
              />

              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <h2 className="text-sm font-bold text-[#031E49]">Recent Security Events</h2>
                <div className="mt-3 divide-y divide-slate-100 text-xs">
                  {(data.transactionSecurity?.recentEvents ?? []).length === 0 ? (
                    <p className="py-3 text-slate-500">No transaction security events recorded.</p>
                  ) : (
                    (data.transactionSecurity?.recentEvents ?? []).slice(0, 6).map((e) => (
                      <div key={e.id} className="flex items-start justify-between gap-2 py-2">
                        <div>
                          <div className="font-semibold text-[#031E49]">{e.eventType} · {e.referenceId}</div>
                          <div className="text-[11px] text-slate-500">{e.summary}</div>
                        </div>
                        <span className="shrink-0 font-semibold text-[#031E49]">
                          {e.riskLevel} {e.riskScore !== null ? `(${e.riskScore})` : ''}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {section === 'identity' && data.identityOperations && (
            <div className="space-y-4">
              <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <MetricCard label="Verification Volume" value={data.identityOperations.total} />
                <MetricCard label="Success Rate" value={`${data.identityOperations.successRate}%`} accent="emerald" />
                <MetricCard label="Failure Rate" value={`${data.identityOperations.failureRate}%`} accent="red" />
                <MetricCard label="Pending Reviews" value={data.identityOperations.pending} accent="blue" />
              </section>
              <TrendBarChart title="Identity Verification Trends" data={data.identityOperations.dailySeries} />
              <IdentroKycPanel
                subjectRole="DIRECTOR"
                organizationId={inst.id}
                defaultSubjectName={
                  inst.enterpriseProfile?.authorizedRepresentatives?.[0]?.fullName ?? user?.fullName ?? ''
                }
                title="Executive Director & Authorized Rep Verification (NIN, BVN & Address)"
                subtitle="Live identity verification for bank directors, compliance officers, and authorized signatories."
                onCompleted={() => void loadWorkspace(inst.id)}
              />
            </div>
          )}

          {section === 'security' && data.transactionSecurity && (
            <div className="space-y-4">
              <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <MetricCard label="Idempotency Ops" value={data.transactionSecurity.idempotencyOperations} />
                <MetricCard label="Duplicates Prevented" value={data.transactionSecurity.duplicatesPrevented} accent="emerald" />
                <MetricCard label="Payload Mismatches" value={data.transactionSecurity.payloadMismatches} accent="amber" />
                <MetricCard label="Fraud Scoring Ops" value={data.transactionSecurity.fraudScoringRequests} accent="blue" />
                <MetricCard label="Blocked / Flagged" value={data.transactionSecurity.blockedOrFlagged} accent="red" />
              </section>

              <HorizontalBreakdownChart
                title="Transaction Risk Distribution"
                items={[
                  { label: 'LOW RISK', count: data.transactionSecurity.riskDistribution.LOW, color: '#00B16A' },
                  { label: 'MEDIUM RISK', count: data.transactionSecurity.riskDistribution.MEDIUM, color: '#0B5ED7' },
                  { label: 'HIGH RISK', count: data.transactionSecurity.riskDistribution.HIGH, color: '#d97706' },
                  { label: 'CRITICAL RISK', count: data.transactionSecurity.riskDistribution.CRITICAL, color: '#dc2626' },
                ]}
              />

              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Reference</th>
                      <th className="px-4 py-2.5 font-semibold">Event Type</th>
                      <th className="px-4 py-2.5 font-semibold">Risk</th>
                      <th className="px-4 py-2.5 font-semibold">Summary</th>
                      <th className="px-4 py-2.5 font-semibold">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.transactionSecurity.recentEvents.map((e) => (
                      <tr key={e.id}>
                        <td className="px-4 py-2.5 font-mono text-[11px] font-semibold text-[#031E49]">{e.referenceId}</td>
                        <td className="px-4 py-2.5 font-semibold">{e.eventType}</td>
                        <td className="px-4 py-2.5">{e.riskLevel} ({e.riskScore ?? '—'})</td>
                        <td className="px-4 py-2.5 text-slate-600">{e.summary}</td>
                        <td className="px-4 py-2.5 text-slate-500">{new Date(e.createdAt).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section === 'banking' && data.bankingIntelligence && (
            <div className="space-y-4">
              <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <MetricCard label="Name Enquiries" value={data.bankingIntelligence.totalEnquiries} />
                <MetricCard label="Exact Matches" value={data.bankingIntelligence.matched} accent="emerald" />
                <MetricCard label="Avg Match Score" value={`${data.bankingIntelligence.avgMatchScore}%`} accent="blue" />
                <MetricCard label="Active Banks Queried" value={data.bankingIntelligence.bankDirectoryCount} />
              </section>

              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <div className="border-b border-slate-100 px-4 py-3 text-sm font-bold text-[#031E49]">
                  Bank Network Health & Enquiry Performance
                </div>
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Bank Code</th>
                      <th className="px-4 py-2.5 font-semibold">Bank Name</th>
                      <th className="px-4 py-2.5 font-semibold">Enquiries</th>
                      <th className="px-4 py-2.5 font-semibold">Avg Latency</th>
                      <th className="px-4 py-2.5 font-semibold">Network Health</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.bankingIntelligence.bankNetworkHealth.map((b) => (
                      <tr key={b.bankCode}>
                        <td className="px-4 py-2.5 font-mono text-[11px]">{b.bankCode}</td>
                        <td className="px-4 py-2.5 font-semibold text-[#031E49]">{b.bankName}</td>
                        <td className="px-4 py-2.5">{b.enquiries}</td>
                        <td className="px-4 py-2.5">{b.avgLatencyMs} ms</td>
                        <td className={`px-4 py-2.5 font-semibold ${b.status === 'OPERATIONAL' ? 'text-[#00B16A]' : 'text-amber-600'}`}>{b.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section === 'api' && data.apiOverview && (
            <div className="space-y-4">
              <HorizontalBreakdownChart
                title="Institutional API Requests by Service"
                items={data.apiOverview.byService.map((s) => ({
                  label: s.service.replace(/_/g, ' '),
                  count: s.total,
                  detail: `${s.success} ok · ${s.failed} failed`,
                  color: '#031E49',
                }))}
              />
              <TrendBarChart title="Daily API Volume" data={data.apiOverview.dailySeries} />
            </div>
          )}

          {section === 'compliance' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-bold text-[#031E49]">Regulatory & Institutional Contacts</h2>
                <dl className="mt-3 grid gap-3 text-xs sm:grid-cols-2">
                  <div><dt className="text-slate-500">Institution Type</dt><dd className="font-semibold text-[#031E49]">{inst.enterpriseProfile?.institutionType}</dd></div>
                  <div><dt className="text-slate-500">Regulatory Authority</dt><dd className="font-semibold text-[#031E49]">{inst.enterpriseProfile?.regulatoryAuthority || '—'}</dd></div>
                  <div><dt className="text-slate-500">License Number</dt><dd className="font-semibold text-[#031E49]">{inst.enterpriseProfile?.licenseNumber || '—'}</dd></div>
                  <div><dt className="text-slate-500">Regulatory ID</dt><dd className="font-semibold text-[#031E49]">{inst.enterpriseProfile?.regulatoryIdentifier || '—'}</dd></div>
                  <div><dt className="text-slate-500">Compliance Contact</dt><dd className="font-semibold text-[#031E49]">{inst.enterpriseProfile?.complianceContactName} ({inst.enterpriseProfile?.complianceContactEmail})</dd></div>
                  <div><dt className="text-slate-500">Technical Contact</dt><dd className="font-semibold text-[#031E49]">{inst.enterpriseProfile?.technicalContactName} ({inst.enterpriseProfile?.technicalContactEmail})</dd></div>
                </dl>
              </div>
              <BusinessDocumentsPanel organizationId={inst.id} organizationName={inst.legalName} />
            </div>
          )}

          {section === 'team' && (
            <div className="space-y-3">
              <div className="flex justify-end">
                <Link href="/organizations" className="rounded-lg bg-[#031E49] px-3.5 py-2 text-xs font-bold text-white">
                  Manage Institutional Members & Roles
                </Link>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Member</th>
                      <th className="px-4 py-2.5 font-semibold">Role</th>
                      <th className="px-4 py-2.5 font-semibold">Joined</th>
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
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section === 'audit' && (
            <div className="space-y-3">
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Action</th>
                      <th className="px-4 py-2.5 font-semibold">Actor</th>
                      <th className="px-4 py-2.5 font-semibold">Outcome</th>
                      <th className="px-4 py-2.5 font-semibold">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {auditRows.map((a) => (
                      <tr key={a.id}>
                        <td className="px-4 py-2.5 font-mono text-[11px] font-semibold text-[#031E49]">{a.action}</td>
                        <td className="px-4 py-2.5 text-slate-600">{a.email || 'System'}</td>
                        <td className="px-4 py-2.5">{a.outcome}</td>
                        <td className="px-4 py-2.5 text-slate-500">{new Date(a.createdAt).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {auditTotalPages > 1 && (
                <div className="flex justify-end gap-2 text-xs">
                  <button type="button" disabled={auditPage <= 1} onClick={() => setAuditPage((p) => p - 1)} className="rounded-lg border border-slate-300 bg-white px-3 py-1 font-semibold disabled:opacity-50">Previous</button>
                  <span>Page {auditPage} of {auditTotalPages}</span>
                  <button type="button" disabled={auditPage >= auditTotalPages} onClick={() => setAuditPage((p) => p + 1)} className="rounded-lg border border-slate-300 bg-white px-3 py-1 font-semibold disabled:opacity-50">Next</button>
                </div>
              )}
            </div>
          )}

          {section === 'settings' && (
            <form onSubmit={handleSaveSettings} className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-bold text-[#031E49]">Institutional Settings</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <input type="email" value={officialEmail} onChange={(e) => setOfficialEmail(e.target.value)} placeholder="Official Email" className="nex-input px-3 py-2" />
                <input type="tel" value={officialPhone} onChange={(e) => setOfficialPhone(e.target.value)} placeholder="Official Phone" className="nex-input px-3 py-2" />
                <div className="sm:col-span-2">
                  <ImageUploadField
                    id="ent-settings-logo"
                    label="Institution Logo"
                    purpose="ORGANIZATION_LOGO"
                    value={logoUrl}
                    onChange={setLogoUrl}
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button type="submit" disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg bg-[#031E49] px-4 py-2 text-xs font-bold text-white">
                  {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Save Settings
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </RoleDashboardShell>
  )
}
