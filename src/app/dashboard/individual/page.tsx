'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  Activity,
  AlertCircle,
  BadgeCheck,
  Bell,
  CheckCircle2,
  Fingerprint,
  History,
  KeyRound,
  LayoutDashboard,
  Loader2,
  Lock,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import {
  EmptyState,
  LoadingSkeleton,
  MetricCard,
  TrendBarChart,
} from '@/components/dashboard/dashboard-charts'
import {
  RoleDashboardShell,
  type DashboardNavItem,
} from '@/components/dashboard/role-dashboard-shell'
import { ImageUploadField } from '@/components/ui/image-upload-field'
import { IdentroKycPanel } from '@/components/verification/identro-kyc-panel'
import { NexCheckWalletCard } from '@/components/wallet/nexcheck-wallet-card'
import { useAuth } from '@/context/auth-context'
import { useToast } from '@/context/toast-context'
import {
  ApiClientError,
  accountApi,
  authApi,
  dashboardsApi,
  profileApi,
} from '@/lib/api'
import type {
  ActiveSessionItem,
  DateRangeKey,
  IndividualDashboardData,
  NotificationItem,
  TwoFactorSetupData,
  UserPreferenceData,
  VerificationRecordItem,
} from '@/lib/types'

const INDIVIDUAL_NAV: DashboardNavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'identity', label: 'My Identity', icon: Fingerprint },
  { id: 'verifications', label: 'Verification History', icon: History },
  { id: 'nexpass', label: 'NexPass', icon: BadgeCheck },
  { id: 'activity', label: 'Activity', icon: Activity },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'settings', label: 'Settings', icon: Settings },
]

export default function IndividualDashboardPage() {
  const { user, restoreSession } = useAuth()
  const [section, setSection] = useState('overview')
  const [range, setRange] = useState<DateRangeKey>('30d')

  const [overview, setOverview] = useState<IndividualDashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  // Verification history state
  const [verItems, setVerItems] = useState<VerificationRecordItem[]>([])
  const [verPage, setVerPage] = useState(1)
  const [verTotalPages, setVerTotalPages] = useState(1)
  const [verStatus, setVerStatus] = useState('')
  const [verSearch, setVerSearch] = useState('')

  // Activity state
  const [actItems, setActItems] = useState<
    Array<{
      id: string
      action: string
      severity: string
      outcome: string
      ipAddress: string | null
      reason: string | null
      createdAt: string
    }>
  >([])
  const [actPage, setActPage] = useState(1)
  const [actTotalPages, setActTotalPages] = useState(1)

  // Notifications, preferences & sessions state
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [prefs, setPrefs] = useState<UserPreferenceData | null>(null)
  const [sessions, setSessions] = useState<ActiveSessionItem[]>([])
  const [busy, setBusy] = useState(false)

  // Profile quick-edit & security state
  const [fullName, setFullName] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [country, setCountry] = useState('')
  const [stateRegion, setStateRegion] = useState('')
  const [city, setCity] = useState('')
  const [address, setAddress] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [twoFaSetup, setTwoFaSetup] = useState<TwoFactorSetupData | null>(null)
  const [totpCode, setTotpCode] = useState('')

  const loadOverview = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await dashboardsApi.getIndividualOverview(range)
      setOverview(data)
      if (data.individualProfile) {
        setFullName(data.individualProfile.fullName)
        setPhoneNumber(data.individualProfile.phoneNumber)
        setCountry(data.individualProfile.country ?? '')
        setStateRegion(data.individualProfile.state ?? '')
        setCity(data.individualProfile.city ?? '')
        setAddress(data.individualProfile.residentialAddress ?? '')
        setAvatarUrl(data.individualProfile.profilePictureUrl ?? '')
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load Individual Dashboard.')
    } finally {
      setLoading(false)
    }
  }, [range])

  useEffect(() => {
    if (!user || user.accountType !== 'INDIVIDUAL') return
    void loadOverview()
  }, [user, loadOverview])

  useEffect(() => {
    if (!user || user.accountType !== 'INDIVIDUAL') return
    if (section === 'verifications') {
      dashboardsApi
        .listIndividualVerifications({
          page: verPage,
          limit: 10,
          status: verStatus || undefined,
          search: verSearch || undefined,
        })
        .then((res) => {
          setVerItems(res.items)
          setVerTotalPages(res.pagination.totalPages)
        })
        .catch(() => {})
    }
    if (section === 'activity') {
      dashboardsApi
        .listIndividualActivity({ page: actPage, limit: 15 })
        .then((res) => {
          setActItems(res.items)
          setActTotalPages(res.pagination.totalPages)
        })
        .catch(() => {})
    }
    if (section === 'notifications') {
      accountApi
        .listNotifications({ limit: 30 })
        .then((res) => setNotifications(res.items))
        .catch(() => {})
    }
    if (section === 'settings' || section === 'identity') {
      accountApi.getPreferences().then(setPrefs).catch(() => {})
      if (section === 'settings') {
        accountApi.listSessions().then(setSessions).catch(() => {})
      }
    }
  }, [user, section, verPage, verStatus, verSearch, actPage])

  async function handleMarkAllRead() {
    setBusy(true)
    try {
      await accountApi.markAllNotificationsRead()
      const res = await accountApi.listNotifications({ limit: 30 })
      setNotifications(res.items)
      await loadOverview()
      setNotice('All notifications marked as read.')
    } finally {
      setBusy(false)
    }
  }

  async function handleTogglePreference(key: keyof Omit<UserPreferenceData, 'consentUpdatedAt' | 'updatedAt' | 'activeEnvironment'>) {
    if (!prefs) return
    setBusy(true)
    setError(null)
    try {
      const updated = await accountApi.updatePreferences({ [key]: !prefs[key] })
      setPrefs(updated)
      await loadOverview()
      setNotice('Preferences updated.')
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to update preferences.')
    } finally {
      setBusy(false)
    }
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await profileApi.updateIndividualProfile({
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim(),
        country: country.trim() || null,
        state: stateRegion.trim() || null,
        city: city.trim() || null,
        residentialAddress: address.trim() || null,
        profilePictureUrl: avatarUrl.trim() || null,
      })
      await restoreSession()
      await loadOverview()
      setNotice('Personal profile updated.')
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to save profile.')
    } finally {
      setBusy(false)
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await accountApi.changePassword({ currentPassword, newPassword, confirmPassword })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setNotice('Password changed successfully.')
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to change password.')
    } finally {
      setBusy(false)
    }
  }

  async function handleRevokeSession(sessionId: string) {
    setBusy(true)
    try {
      await accountApi.revokeSession(sessionId)
      const list = await accountApi.listSessions()
      setSessions(list)
      setNotice('Session revoked.')
    } finally {
      setBusy(false)
    }
  }

  async function handleStart2fa() {
    setBusy(true)
    setError(null)
    try {
      const data = await authApi.setupTwoFactor()
      setTwoFaSetup(data)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to start 2FA setup.')
    } finally {
      setBusy(false)
    }
  }

  async function handleConfirm2fa(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await authApi.verifyTwoFactor({ code: totpCode.trim() })
      setTwoFaSetup(null)
      setTotpCode('')
      await restoreSession()
      setNotice('Two-factor authentication enabled.')
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Invalid authenticator code.')
    } finally {
      setBusy(false)
    }
  }

  const sectionMeta: Record<string, { title: string; subtitle: string }> = {
    overview: {
      title: overview ? `Welcome back, ${overview.welcomeName}` : 'Individual Overview',
      subtitle: 'Personal identity readiness, verification metrics, and account security summary.',
    },
    identity: {
      title: 'My Identity',
      subtitle: 'Personal identity profile, available verification services, and data consent controls.',
    },
    verifications: {
      title: 'Verification History',
      subtitle: 'Track personal verification requests, outcomes, and service latency.',
    },
    nexpass: {
      title: 'NexPass Credentials',
      subtitle: 'Reusable cryptographic identity credentials foundation.',
    },
    activity: {
      title: 'Account Activity',
      subtitle: 'Recent logins, profile edits, and security audit trail.',
    },
    notifications: {
      title: 'Notifications',
      subtitle: 'Security alerts and verification status updates.',
    },
    settings: {
      title: 'Personal Settings',
      subtitle: 'Profile details, password security, 2FA, active sessions, and privacy preferences.',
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
      expectedAccountType="INDIVIDUAL"
      portalLabel="Individual Dashboard"
      navItems={INDIVIDUAL_NAV}
      activeSection={section}
      onSelectSection={(id) => {
        setSection(id)
        setError(null)
        setNotice(null)
      }}
      title={sectionMeta[section]?.title ?? 'Individual Dashboard'}
      subtitle={sectionMeta[section]?.subtitle}
      unreadNotifications={overview?.notifications.unreadCount ?? 0}
      onOpenNotifications={() => setSection('notifications')}
      range={section === 'overview' ? range : undefined}
      onChangeRange={section === 'overview' ? setRange : undefined}
    >

      {loading && !overview ? (
        <LoadingSkeleton cards={4} />
      ) : overview ? (
        <>
          {section === 'overview' && (
            <div className="space-y-4">
              <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                <MetricCard
                  label="Profile Completion"
                  value={`${overview.profileCompletionPercentage}%`}
                  subtext={overview.profileComplete ? 'Complete' : 'Action needed'}
                  accent="emerald"
                />
                <MetricCard
                  label="Identity Status"
                  value={overview.identityVerificationStatus.replace(/_/g, ' ')}
                  subtext={`Account: ${overview.accountStatus}`}
                />
                <MetricCard
                  label="Total Requests"
                  value={overview.metrics.totalVerifications}
                  subtext={`Window: ${overview.range}`}
                />
                <MetricCard
                  label="Successful"
                  value={overview.metrics.successfulVerifications}
                  accent="emerald"
                />
                <MetricCard
                  label="Pending"
                  value={overview.metrics.pendingVerifications}
                  accent="blue"
                />
                <MetricCard
                  label="Failed"
                  value={overview.metrics.failedVerifications}
                  accent="red"
                />
              </section>

              <NexCheckWalletCard />

              <TrendBarChart
                title="Verification Activity Trend"
                subtitle="Daily personal verification requests"
                data={overview.dailySeries}
              />

              <section className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#031E49]">Recent Activities</h2>
                    <button
                      type="button"
                      onClick={() => setSection('activity')}
                      className="text-xs font-semibold text-[#0B5ED7] hover:underline"
                    >
                      View all
                    </button>
                  </div>
                  <div className="mt-3 divide-y divide-slate-100 text-xs">
                    {overview.recentActivities.length === 0 ? (
                      <p className="py-3 text-slate-500">No recent activities yet.</p>
                    ) : (
                      overview.recentActivities.slice(0, 6).map((a) => (
                        <div key={a.id} className="flex items-start justify-between gap-2 py-2">
                          <div>
                            <div className="font-semibold text-[#031E49]">{a.action}</div>
                            <div className="text-[11px] text-slate-500">
                              {a.outcome} {a.ipAddress ? `· ${a.ipAddress}` : ''}
                            </div>
                          </div>
                          <span className="shrink-0 text-[11px] text-slate-400">
                            {new Date(a.createdAt).toLocaleString()}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#031E49]">Recent Notifications</h2>
                    <button
                      type="button"
                      onClick={() => setSection('notifications')}
                      className="text-xs font-semibold text-[#0B5ED7] hover:underline"
                    >
                      Open center
                    </button>
                  </div>
                  <div className="mt-3 divide-y divide-slate-100 text-xs">
                    {overview.notifications.items.length === 0 ? (
                      <p className="py-3 text-slate-500">No notifications yet.</p>
                    ) : (
                      overview.notifications.items.slice(0, 5).map((n) => (
                        <div key={n.id} className="py-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#031E49]">{n.title}</span>
                            <span className="text-[11px] text-slate-400">
                              {n.read ? 'Read' : 'Unread'}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-500">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </section>
            </div>
          )}

          {section === 'identity' && (
            <div className="space-y-4">
              <IdentroKycPanel
                subjectRole="INDIVIDUAL"
                defaultSubjectName={overview.individualProfile?.fullName ?? user?.fullName ?? ''}
                title="Verify Your Identity (NIN, BVN & Address)"
                subtitle="Verify your National Identification Number, BVN, or Residential Address."
                onCompleted={() => void loadOverview()}
              />

              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-sm font-bold text-[#031E49]">Personal Identity Profile</h2>
                    <p className="text-xs text-slate-500">
                      Status: {overview.identityVerificationStatus} · Completion:{' '}
                      {overview.profileCompletionPercentage}%
                    </p>
                  </div>
                  <Link
                    href="/profile"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#031E49]"
                  >
                    Open Full Profile Page
                  </Link>
                </div>

                <dl className="mt-3 grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <dt className="text-slate-500">Full Name</dt>
                    <dd className="font-semibold text-[#031E49]">{overview.individualProfile?.fullName}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Email</dt>
                    <dd className="font-semibold text-[#031E49]">{overview.individualProfile?.email}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Phone</dt>
                    <dd className="font-semibold text-[#031E49]">{overview.individualProfile?.phoneNumber}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Location</dt>
                    <dd className="font-semibold text-[#031E49]">
                      {[overview.individualProfile?.city, overview.individualProfile?.state, overview.individualProfile?.country]
                        .filter(Boolean)
                        .join(', ') || 'Not set'}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-slate-500">Residential Address</dt>
                    <dd className="font-semibold text-[#031E49]">
                      {overview.individualProfile?.residentialAddress || 'Not set'}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-bold text-[#031E49]">Available Verification Services</h2>
                <div className="mt-3 grid gap-3 md:grid-cols-3">
                  {overview.availableVerificationServices.map((svc) => (
                    <div key={svc.code} className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs">
                      <div className="font-bold text-[#031E49]">{svc.name}</div>
                      <p className="mt-1 text-[11px] text-slate-600">{svc.description}</p>
                      <div className="mt-2 text-[11px] font-semibold text-[#0B5ED7]">
                        Status: {svc.status.replace(/_/g, ' ')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs">
                <div>
                  <div className="font-bold text-[#031E49]">Identity Data Usage Consent</div>
                  <p className="text-[11px] text-slate-500">
                    Control whether verified profile details may be shared upon explicit request.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy || !prefs}
                  onClick={() => void handleTogglePreference('identityDataConsent')}
                  className={`rounded-lg px-3.5 py-2 text-xs font-bold text-white ${
                    prefs?.identityDataConsent ? 'bg-[#00B16A]' : 'bg-slate-600'
                  }`}
                >
                  {prefs?.identityDataConsent ? 'Consent Enabled' : 'Consent Disabled'}
                </button>
              </div>
            </div>
          )}

          {section === 'verifications' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search service or reference..."
                    value={verSearch}
                    onChange={(e) => {
                      setVerPage(1)
                      setVerSearch(e.target.value)
                    }}
                    className="nex-input py-2 pl-8.5 pr-3"
                  />
                </div>
                <select
                  value={verStatus}
                  onChange={(e) => {
                    setVerPage(1)
                    setVerStatus(e.target.value)
                  }}
                  className="nex-input w-40 px-3 py-2"
                >
                  <option value="">All Statuses</option>
                  <option value="SUCCESS">Success</option>
                  <option value="PENDING">Pending</option>
                  <option value="FAILED">Failed</option>
                </select>
              </div>

              {verItems.length === 0 ? (
                <EmptyState
                  title="No Verification Records Found"
                  description="Verification requests initiated for your identity will appear here once recorded."
                />
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Service</th>
                        <th className="px-4 py-2.5 font-semibold">Category</th>
                        <th className="px-4 py-2.5 font-semibold">Reference</th>
                        <th className="px-4 py-2.5 font-semibold">Status</th>
                        <th className="px-4 py-2.5 font-semibold">Latency</th>
                        <th className="px-4 py-2.5 font-semibold">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {verItems.map((v) => (
                        <tr key={v.id}>
                          <td className="px-4 py-2.5 font-semibold text-[#031E49]">{v.serviceName}</td>
                          <td className="px-4 py-2.5 text-slate-600">{v.category}</td>
                          <td className="px-4 py-2.5 font-mono text-[11px] text-slate-600">{v.subjectReference}</td>
                          <td className="px-4 py-2.5 font-semibold text-[#031E49]">{v.status}</td>
                          <td className="px-4 py-2.5 text-slate-600">{v.latencyMs} ms</td>
                          <td className="px-4 py-2.5 text-slate-500">{new Date(v.createdAt).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {verTotalPages > 1 && (
                <div className="flex items-center justify-end gap-2 text-xs">
                  <button type="button" disabled={verPage <= 1} onClick={() => setVerPage((p) => p - 1)} className="rounded-lg border border-slate-300 bg-white px-3 py-1 font-semibold disabled:opacity-50">Previous</button>
                  <span>Page {verPage} of {verTotalPages}</span>
                  <button type="button" disabled={verPage >= verTotalPages} onClick={() => setVerPage((p) => p + 1)} className="rounded-lg border border-slate-300 bg-white px-3 py-1 font-semibold disabled:opacity-50">Next</button>
                </div>
              )}
            </div>
          )}

          {section === 'nexpass' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center gap-2 text-sm font-bold text-[#031E49]">
                  <BadgeCheck className="h-5 w-5 text-[#00B16A]" />
                  NexPass Status: {overview.nexPass.status.replace(/_/g, ' ')}
                </div>
                <p className="mt-1 text-xs text-slate-600">{overview.nexPass.notice}</p>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {overview.nexPass.availableCredentials.map((cred) => (
                    <div key={cred.type} className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs">
                      <div className="font-bold text-[#031E49]">{cred.title}</div>
                      <p className="mt-1 text-[11px] text-slate-600">Requirement: {cred.requirement}</p>
                      <div className="mt-2 text-[11px] font-semibold text-slate-500">
                        Credential State: {cred.status.replace(/_/g, ' ')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-bold text-[#031E49]">Credential History</h2>
                {overview.nexPass.credentialHistory.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500">
                    No NexPass credentials have been issued for this account yet.
                  </p>
                ) : null}
              </div>
            </div>
          )}

          {section === 'activity' && (
            <div className="space-y-3">
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Event</th>
                      <th className="px-4 py-2.5 font-semibold">Outcome</th>
                      <th className="px-4 py-2.5 font-semibold">IP Address</th>
                      <th className="px-4 py-2.5 font-semibold">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {actItems.map((a) => (
                      <tr key={a.id}>
                        <td className="px-4 py-2.5 font-semibold text-[#031E49]">{a.action}</td>
                        <td className="px-4 py-2.5 text-slate-600">{a.outcome}</td>
                        <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500">{a.ipAddress || '—'}</td>
                        <td className="px-4 py-2.5 text-slate-500">{new Date(a.createdAt).toLocaleString()}</td>
                      </tr>
                    ))}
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

          {section === 'notifications' && (
            <div className="space-y-3">
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleMarkAllRead()}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#031E49]"
                >
                  Mark All as Read
                </button>
              </div>
              {notifications.length === 0 ? (
                <EmptyState title="No Notifications" description="You are all caught up." />
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                  {notifications.map((n) => (
                    <div key={n.id} className="flex items-start justify-between gap-3 p-4 text-xs">
                      <div>
                        <div className="font-bold text-[#031E49]">{n.title}</div>
                        <p className="mt-0.5 text-slate-600">{n.message}</p>
                        <div className="mt-1 text-[11px] text-slate-400">
                          {n.category} · {new Date(n.createdAt).toLocaleString()}
                        </div>
                      </div>
                      {!n.read && (
                        <button
                          type="button"
                          onClick={async () => {
                            await accountApi.markNotificationRead(n.id)
                            const res = await accountApi.listNotifications({ limit: 30 })
                            setNotifications(res.items)
                            await loadOverview()
                          }}
                          className="shrink-0 text-xs font-semibold text-[#0B5ED7] hover:underline"
                        >
                          Mark Read
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {section === 'settings' && (
            <div className="space-y-5">
              {/* Personal Profile Update */}
              <form onSubmit={handleSaveProfile} className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-bold text-[#031E49]">Personal Profile</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full Name" className="nex-input px-3 py-2" required />
                  <input type="tel" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} placeholder="Phone Number" className="nex-input px-3 py-2" required />
                  <input type="text" value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Country" className="nex-input px-3 py-2" />
                  <input type="text" value={stateRegion} onChange={(e) => setStateRegion(e.target.value)} placeholder="State" className="nex-input px-3 py-2" />
                  <input type="text" value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="nex-input px-3 py-2" />
                  <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Residential Address" className="nex-input px-3 py-2" />
                  <div className="sm:col-span-2">
                    <ImageUploadField
                      id="ind-settings-avatar"
                      label="Profile Picture"
                      purpose="PROFILE_PICTURE"
                      value={avatarUrl}
                      onChange={setAvatarUrl}
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button type="submit" disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg bg-[#031E49] px-4 py-2 text-xs font-bold text-white">
                    <Save className="h-3.5 w-3.5" /> Save Personal Profile
                  </button>
                </div>
              </form>

              {/* Password Management & 2FA */}
              <div className="grid gap-4 lg:grid-cols-2">
                <form onSubmit={handleChangePassword} className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#031E49]">
                    <Lock className="h-4 w-4 text-[#0B5ED7]" /> Password Management
                  </div>
                  <input type="password" required placeholder="Current Password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="nex-input px-3 py-2" />
                  <input type="password" required placeholder="New Strong Password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="nex-input px-3 py-2" />
                  <input type="password" required placeholder="Confirm New Password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="nex-input px-3 py-2" />
                  <button type="submit" disabled={busy} className="rounded-lg bg-[#031E49] px-4 py-2 text-xs font-bold text-white">
                    Update Password
                  </button>
                </form>

                <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#031E49]">
                    <KeyRound className="h-4 w-4 text-[#00B16A]" /> Two-Factor Authentication
                  </div>
                  <p className="text-xs text-slate-600">
                    Current Status: <strong>{user?.twoFactorEnabled ? 'Enabled (TOTP)' : 'Not Enabled'}</strong>
                  </p>
                  {!user?.twoFactorEnabled && !twoFaSetup && (
                    <button type="button" disabled={busy} onClick={() => void handleStart2fa()} className="rounded-lg bg-[#00B16A] px-4 py-2 text-xs font-bold text-white">
                      Enable Authenticator 2FA
                    </button>
                  )}
                  {twoFaSetup && (
                    <form onSubmit={handleConfirm2fa} className="space-y-2.5">
                      <img src={twoFaSetup.qrCodeDataUrl} alt="2FA QR Code" className="h-28 w-28 rounded border border-slate-200 p-1" />
                      <div className="font-mono text-[11px] text-[#031E49]">{twoFaSetup.secret}</div>
                      <input type="text" required placeholder="Enter 6-digit code" value={totpCode} onChange={(e) => setTotpCode(e.target.value)} className="nex-input px-3 py-2" />
                      <button type="submit" disabled={busy} className="rounded-lg bg-[#031E49] px-4 py-2 text-xs font-bold text-white">
                        Confirm 2FA
                      </button>
                    </form>
                  )}
                </div>
              </div>

              {/* Active Sessions */}
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center gap-2 text-sm font-bold text-[#031E49]">
                  <ShieldCheck className="h-4 w-4 text-[#00B16A]" /> Active Sessions ({sessions.length})
                </div>
                <div className="mt-3 divide-y divide-slate-100 text-xs">
                  {sessions.map((s) => (
                    <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                      <div>
                        <div className="font-semibold text-[#031E49]">
                          {s.isCurrent ? 'Current Session' : 'Active Device'} · {s.ipAddress || 'Unknown IP'}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Last active: {new Date(s.lastUsedAt).toLocaleString()}
                        </div>
                      </div>
                      {!s.isCurrent && (
                        <button type="button" disabled={busy} onClick={() => void handleRevokeSession(s.id)} className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline">
                          <Trash2 className="h-3.5 w-3.5" /> Revoke
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Notification & Privacy Preferences */}
              {prefs && (
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <h2 className="text-sm font-bold text-[#031E49]">Notification & Privacy Preferences</h2>
                  <div className="mt-3 divide-y divide-slate-100 text-xs">
                    {(
                      [
                        ['emailNotifications', 'Email Notifications'],
                        ['securityAlerts', 'Security Alerts'],
                        ['verificationAlerts', 'Verification Alerts'],
                        ['identityDataConsent', 'Identity Data Usage Consent'],
                      ] as const
                    ).map(([key, label]) => (
                      <div key={key} className="flex items-center justify-between py-2.5">
                        <span className="font-medium text-[#031E49]">{label}</span>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleTogglePreference(key)}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-[11px] font-semibold text-[#031E49]"
                        >
                          {prefs[key] ? 'Enabled' : 'Disabled'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      ) : null}
    </RoleDashboardShell>
  )
}
