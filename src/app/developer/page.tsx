'use client'

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  FileSearch,
  Key,
  Layers,
  Loader2,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react'
import { WorkspaceShell, type WorkspaceNavItem } from '@/components/layout/workspace-shell'
import {
  NexButton,
  NexCard,
  NexSearchInput,
  NexStatCard,
  NexTable,
} from '@/components/ui/design-system'
import { useAuth } from '@/context/auth-context'
import { useToast } from '@/context/toast-context'
import { ApiClientError, developerApi, organizationsApi } from '@/lib/api'
import type {
  ApiEnvironment,
  ApiKeyEventItem,
  ApiKeyStatus,
  DeveloperCatalogueResponse,
  DeveloperCatalogueServiceItem,
  DeveloperEntitlementsResponse,
  OrganizationProfileData,
  SafeApiKeyItem,
  ServiceAccessRequestItem,
  ServiceCategory,
} from '@/lib/types'

const CATEGORY_LABELS: Record<ServiceCategory, string> = {
  IDENTITY_VERIFICATION: 'Identity Verification',
  BANKING_INTELLIGENCE: 'Banking Intelligence',
  TRANSACTION_SECURITY: 'Transaction Security',
  THREAT_INTELLIGENCE: 'Threat Intelligence',
  BILL_PAYMENTS: 'Bill Payments',
  VAPT_SECURITY: 'VAPT & Security',
}

function formatStatusLabel(status: string): string {
  return status
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

function statusPillClasses(status: string): string {
  switch (status) {
    case 'AVAILABLE':
    case 'ACTIVE':
    case 'APPROVED':
      return 'bg-[#00B16A]/10 text-[#008751] border-[#00B16A]/25'
    case 'PENDING_APPROVAL':
    case 'PENDING_REVIEW':
    case 'INFO_REQUESTED':
    case 'UNDER_DEVELOPMENT':
    case 'COMING_SOON':
      return 'bg-amber-50 text-amber-800 border-amber-200'
    case 'SUSPENDED':
    case 'TEMPORARILY_UNAVAILABLE':
      return 'bg-orange-50 text-orange-800 border-orange-200'
    case 'REVOKED':
    case 'REJECTED':
    case 'DISABLED':
    case 'EXPIRED':
      return 'bg-red-50 text-red-700 border-red-200'
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200'
  }
}

export default function DeveloperPortalPage() {
  const router = useRouter()
  const { user, isLoading, logout, restoreSession } = useAuth()
  const { push: pushToast } = useToast()
  const showToast = useCallback(
    (opts: { type: 'success' | 'error' | 'info' | 'warning'; title: string; message: string }) => {
      pushToast(opts.type, opts.message, opts.title)
    },
    [pushToast]
  )

  const [section, setSection] = useState<'keys' | 'catalogue' | 'entitlements' | 'history'>('keys')
  const [organizations, setOrganizations] = useState<OrganizationProfileData[]>([])
  const [activeOrgId, setActiveOrgId] = useState<string | null>(null)
  const [switchingOrg, setSwitchingOrg] = useState(false)

  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [catalogueData, setCatalogueData] = useState<DeveloperCatalogueResponse | null>(null)
  const [entitlementsData, setEntitlementsData] = useState<DeveloperEntitlementsResponse | null>(null)
  const [requests, setRequests] = useState<ServiceAccessRequestItem[]>([])
  const [apiKeys, setApiKeys] = useState<SafeApiKeyItem[]>([])

  // Filters
  const [keySearch, setKeySearch] = useState('')
  const [keyEnvFilter, setKeyEnvFilter] = useState<'' | ApiEnvironment>('')
  const [keyStatusFilter, setKeyStatusFilter] = useState<'' | ApiKeyStatus>('')
  const [catSearch, setCatSearch] = useState('')
  const [catFilter, setCatFilter] = useState<'' | ServiceCategory>('')

  // Modals / Drawers
  const [createKeyOpen, setCreateKeyOpen] = useState(false)
  const [newKeyName, setNewKeyName] = useState('')
  const [newKeyDesc, setNewKeyDesc] = useState('')
  const [newKeyEnv, setNewKeyEnv] = useState<ApiEnvironment>('SANDBOX')
  const [newKeyScopes, setNewKeyScopes] = useState<string[]>([])
  const [newKeyIps, setNewKeyIps] = useState('')

  const [oneTimeReveal, setOneTimeReveal] = useState<{
    title: string
    secret: string
    keyId: string
    warning: string
  } | null>(null)
  const [copiedSecret, setCopiedSecret] = useState(false)

  const [selectedKeyDetail, setSelectedKeyDetail] = useState<{
    apiKey: SafeApiKeyItem
    events: ApiKeyEventItem[]
  } | null>(null)
  const [editKeyName, setEditKeyName] = useState('')
  const [editKeyDesc, setEditKeyDesc] = useState('')
  const [editKeyScopes, setEditKeyScopes] = useState<string[]>([])

  const [requestServiceTarget, setRequestServiceTarget] =
    useState<DeveloperCatalogueServiceItem | null>(null)
  const [reqEnvs, setReqEnvs] = useState<ApiEnvironment[]>(['SANDBOX'])
  const [reqScopes, setReqScopes] = useState<string[]>([])
  const [reqJustification, setReqJustification] = useState('')
  const [reqVolume, setReqVolume] = useState('')
  const [reqUseCase, setReqUseCase] = useState('')

  useEffect(() => {
    if (isLoading) return
    if (!user) {
      router.replace('/login')
      return
    }
    if (user.isInternalAdmin) {
      router.replace('/admin/entitlements')
      return
    }
    if (user.accountType === 'INDIVIDUAL') {
      router.replace('/dashboard/individual')
      return
    }
    if (!user.accountType) {
      router.replace('/onboarding')
    }
  }, [isLoading, user, router])

  const loadDeveloperWorkspace = useCallback(
    async (explicitOrgId?: string) => {
      setLoading(true)
      try {
        const orgList = await organizationsApi.list(false)
        setOrganizations(orgList.organizations)
        const resolvedOrgId =
          explicitOrgId ??
          orgList.activeOrganizationId ??
          orgList.defaultOrganizationId ??
          orgList.organizations[0]?.id ??
          null
        setActiveOrgId(resolvedOrgId)

        if (!resolvedOrgId) {
          setCatalogueData(null)
          setEntitlementsData(null)
          setRequests([])
          setApiKeys([])
          return
        }

        const [cat, ent, reqs, keys] = await Promise.all([
          developerApi.getCatalogue(resolvedOrgId),
          developerApi.getEntitlements(resolvedOrgId),
          developerApi.listRequests(resolvedOrgId),
          developerApi.listApiKeys({ organizationId: resolvedOrgId }),
        ])
        setCatalogueData(cat)
        setEntitlementsData(ent)
        setRequests(reqs.requests)
        setApiKeys(keys.apiKeys)
      } catch (err) {
        const msg =
          err instanceof ApiClientError ? err.message : 'Unable to load Developer Portal data.'
        showToast({ type: 'error', title: 'Developer Portal Error', message: msg })
      } finally {
        setLoading(false)
      }
    },
    [showToast]
  )

  useEffect(() => {
    if (!isLoading && user && !user.isInternalAdmin && user.accountType !== 'INDIVIDUAL') {
      void loadDeveloperWorkspace()
    }
  }, [isLoading, user, loadDeveloperWorkspace])

  const handleSwitchOrg = async (orgId: string) => {
    setSwitchingOrg(true)
    try {
      await organizationsApi.switchActive(orgId)
      await restoreSession()
      await loadDeveloperWorkspace(orgId)
      showToast({ type: 'success', title: 'Organization Switched', message: 'Active workspace updated.' })
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Switch Failed',
        message: err instanceof ApiClientError ? err.message : 'Could not switch organization.',
      })
    } finally {
      setSwitchingOrg(false)
    }
  }

  const allowedScopesForNewKey = useMemo(() => {
    return entitlementsData?.allowedScopesByEnvironment[newKeyEnv] ?? []
  }, [entitlementsData, newKeyEnv])

  const openCreateKeyModal = () => {
    const defaultEnv: ApiEnvironment =
      (entitlementsData?.allowedScopesByEnvironment.SANDBOX?.length ?? 0) > 0
        ? 'SANDBOX'
        : (entitlementsData?.allowedScopesByEnvironment.LIVE?.length ?? 0) > 0
          ? 'LIVE'
          : 'SANDBOX'
    setNewKeyName('')
    setNewKeyDesc('')
    setNewKeyEnv(defaultEnv)
    setNewKeyScopes(entitlementsData?.allowedScopesByEnvironment[defaultEnv] ?? [])
    setNewKeyIps('')
    setCreateKeyOpen(true)
  }

  const handleChangeNewKeyEnv = (env: ApiEnvironment) => {
    setNewKeyEnv(env)
    setNewKeyScopes(entitlementsData?.allowedScopesByEnvironment[env] ?? [])
  }

  const toggleScopeSelection = (
    scope: string,
    list: string[],
    setter: (next: string[]) => void
  ) => {
    setter(list.includes(scope) ? list.filter((s) => s !== scope) : [...list, scope])
  }

  const handleCreateApiKey = async (e: FormEvent) => {
    e.preventDefault()
    if (!activeOrgId) return
    setBusy(true)
    try {
      const allowedIps = newKeyIps
        .split(',')
        .map((ip) => ip.trim())
        .filter(Boolean)
      const res = await developerApi.createApiKey(
        {
          name: newKeyName.trim(),
          description: newKeyDesc.trim() || undefined,
          environment: newKeyEnv,
          scopes: newKeyScopes,
          allowedIps: allowedIps.length > 0 ? allowedIps : undefined,
        },
        activeOrgId
      )
      setCreateKeyOpen(false)
      setCopiedSecret(false)
      setOneTimeReveal({
        title: `API Key Created — ${res.apiKey.name}`,
        secret: res.oneTimeSecret,
        keyId: res.apiKey.keyId,
        warning: res.warning,
      })
      showToast({
        type: 'success',
        title: 'API Key Issued',
        message: 'Copy your one-time secret key now before closing the dialog.',
      })
      await loadDeveloperWorkspace(activeOrgId)
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Cannot Create API Key',
        message: err instanceof ApiClientError ? err.message : 'Failed to create API key.',
      })
    } finally {
      setBusy(false)
    }
  }

  const openKeyDetail = async (key: SafeApiKeyItem) => {
    if (!activeOrgId) return
    setBusy(true)
    try {
      const detail = await developerApi.getApiKeyDetail(key.id, activeOrgId)
      setSelectedKeyDetail({ apiKey: detail.apiKey, events: detail.events })
      setEditKeyName(detail.apiKey.name)
      setEditKeyDesc(detail.apiKey.description ?? '')
      setEditKeyScopes(detail.apiKey.scopes)
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Failed to Load Key',
        message: err instanceof ApiClientError ? err.message : 'Unable to inspect key details.',
      })
    } finally {
      setBusy(false)
    }
  }

  const handleSaveKeyEdits = async (e: FormEvent) => {
    e.preventDefault()
    if (!selectedKeyDetail || !activeOrgId) return
    setBusy(true)
    try {
      await developerApi.updateApiKey(
        selectedKeyDetail.apiKey.id,
        {
          name: editKeyName.trim(),
          description: editKeyDesc.trim() || null,
          scopes: editKeyScopes,
        },
        activeOrgId
      )
      showToast({ type: 'success', title: 'API Key Updated', message: 'Key metadata and scopes saved.' })
      setSelectedKeyDetail(null)
      await loadDeveloperWorkspace(activeOrgId)
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Update Failed',
        message: err instanceof ApiClientError ? err.message : 'Could not update API key.',
      })
    } finally {
      setBusy(false)
    }
  }

  const handleRotateKey = async (key: SafeApiKeyItem) => {
    if (!activeOrgId) return
    setBusy(true)
    try {
      const res = await developerApi.rotateApiKey(key.id, activeOrgId)
      setCopiedSecret(false)
      setOneTimeReveal({
        title: `API Key Rotated — ${res.apiKey.name}`,
        secret: res.oneTimeSecret,
        keyId: res.apiKey.keyId,
        warning: res.warning,
      })
      showToast({
        type: 'success',
        title: 'API Key Rotated',
        message: 'Previous credential revoked immediately. Copy the new secret now.',
      })
      setSelectedKeyDetail(null)
      await loadDeveloperWorkspace(activeOrgId)
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Rotation Failed',
        message: err instanceof ApiClientError ? err.message : 'Could not rotate API key.',
      })
    } finally {
      setBusy(false)
    }
  }

  const handleToggleSuspendKey = async (key: SafeApiKeyItem) => {
    if (!activeOrgId) return
    setBusy(true)
    try {
      const res = await developerApi.suspendApiKey(
        key.id,
        key.status === 'SUSPENDED'
          ? 'Reactivated from Developer Portal'
          : 'Paused from Developer Portal',
        activeOrgId
      )
      showToast({
        type: 'success',
        title: res.apiKey.status === 'SUSPENDED' ? 'API Key Suspended' : 'API Key Reactivated',
        message: `${res.apiKey.name} is now ${res.apiKey.status}.`,
      })
      await loadDeveloperWorkspace(activeOrgId)
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Action Failed',
        message: err instanceof ApiClientError ? err.message : 'Unable to change key status.',
      })
    } finally {
      setBusy(false)
    }
  }

  const handleRevokeKey = async (key: SafeApiKeyItem) => {
    if (!activeOrgId) return
    setBusy(true)
    try {
      await developerApi.revokeApiKey(key.id, 'Permanently revoked by organization member', activeOrgId)
      showToast({
        type: 'warning',
        title: 'API Key Revoked',
        message: `${key.name} has been permanently revoked and will immediately fail authentication.`,
      })
      setSelectedKeyDetail(null)
      await loadDeveloperWorkspace(activeOrgId)
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Revocation Failed',
        message: err instanceof ApiClientError ? err.message : 'Unable to revoke API key.',
      })
    } finally {
      setBusy(false)
    }
  }

  const openRequestModal = (svc: DeveloperCatalogueServiceItem) => {
    setRequestServiceTarget(svc)
    setReqEnvs(svc.supportedEnvironments.includes('SANDBOX') ? ['SANDBOX'] : [...svc.supportedEnvironments])
    setReqScopes([...svc.availableScopes])
    setReqJustification('')
    setReqVolume('')
    setReqUseCase('')
  }

  const handleSubmitAccessRequest = async (e: FormEvent) => {
    e.preventDefault()
    if (!requestServiceTarget || !activeOrgId) return
    setBusy(true)
    try {
      await developerApi.submitAccessRequest(
        {
          serviceCode: requestServiceTarget.code,
          requestedEnvironments: reqEnvs,
          requestedScopes: reqScopes,
          businessJustification: reqJustification.trim(),
          expectedMonthlyVolume: reqVolume.trim() || undefined,
          useCaseSummary: reqUseCase.trim() || undefined,
        },
        activeOrgId
      )
      setRequestServiceTarget(null)
      showToast({
        type: 'success',
        title: 'Access Request Submitted',
        message: `${requestServiceTarget.name} is now pending NexCheck Administrator review.`,
      })
      await loadDeveloperWorkspace(activeOrgId)
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Request Failed',
        message: err instanceof ApiClientError ? err.message : 'Could not submit service access request.',
      })
    } finally {
      setBusy(false)
    }
  }

  const copySecretToClipboard = async () => {
    if (!oneTimeReveal) return
    try {
      await navigator.clipboard.writeText(oneTimeReveal.secret)
      setCopiedSecret(true)
      showToast({ type: 'success', title: 'Copied', message: 'API secret copied to clipboard.' })
    } catch {
      showToast({ type: 'warning', title: 'Manual Copy Needed', message: 'Select and copy the key text directly.' })
    }
  }

  const filteredKeys = useMemo(() => {
    return apiKeys.filter((k) => {
      if (keyEnvFilter && k.environment !== keyEnvFilter) return false
      if (keyStatusFilter && k.status !== keyStatusFilter) return false
      if (keySearch.trim()) {
        const q = keySearch.toLowerCase()
        return (
          k.name.toLowerCase().includes(q) ||
          k.keyId.toLowerCase().includes(q) ||
          k.keyPrefix.toLowerCase().includes(q) ||
          k.scopes.some((s) => s.toLowerCase().includes(q))
        )
      }
      return true
    })
  }, [apiKeys, keyEnvFilter, keyStatusFilter, keySearch])

  const filteredCatalogue = useMemo(() => {
    const list = catalogueData?.services ?? []
    return list.filter((svc) => {
      if (catFilter && svc.category !== catFilter) return false
      if (catSearch.trim()) {
        const q = catSearch.toLowerCase()
        return (
          svc.name.toLowerCase().includes(q) ||
          svc.code.toLowerCase().includes(q) ||
          svc.description.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [catalogueData, catFilter, catSearch])

  const backHref =
    user?.accountType === 'BANKING_ENTERPRISE' ? '/dashboard/enterprise' : '/dashboard/business'

  const navItems: WorkspaceNavItem[] = [
    { id: 'keys', label: 'API Keys', icon: Key },
    { id: 'catalogue', label: 'Service Catalogue', icon: Layers },
    { id: 'entitlements', label: 'Approved & Requests', icon: ShieldCheck },
    { id: 'history', label: 'Audit History', icon: FileSearch },
    { id: 'back', label: 'Back to Dashboard', icon: ArrowLeft, href: backHref },
  ]

  if (isLoading || !user || user.isInternalAdmin || user.accountType === 'INDIVIDUAL') {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#F5F7FB]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#031E49]">
          <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
          Loading Developer Portal...
        </div>
      </div>
    )
  }

  const activeKeyCount = apiKeys.filter((k) => k.status === 'ACTIVE').length
  const activeEntitlementCount =
    entitlementsData?.entitlements.filter((e) => e.status === 'ACTIVE').length ?? 0
  const pendingReqCount = requests.filter(
    (r) => r.status === 'PENDING_REVIEW' || r.status === 'INFO_REQUESTED'
  ).length
  const totalApprovedScopes =
    (entitlementsData?.allowedScopesByEnvironment.SANDBOX.length ?? 0) +
    (entitlementsData?.allowedScopesByEnvironment.LIVE.length ?? 0)

  const canManageOrgKeys =
    catalogueData?.organization.membershipRole !== 'VIEWER'

  return (
    <WorkspaceShell
      navItems={navItems}
      activeId={section}
      onSelectItem={(item) => {
        if (!item.href) {
          setSection(item.id as 'keys' | 'catalogue' | 'entitlements' | 'history')
        }
      }}
      title="Developer Portal & API Access"
      subtitle="Manage scoped API credentials and submit service access requests for NexCheck administrative approval."
      userFullName={user.fullName || user.email}
      userRoleLabel={
        user.accountType === 'BANKING_ENTERPRISE'
          ? 'Enterprise Developer Portal'
          : 'Business Developer Portal'
      }
      organizations={organizations}
      activeOrgId={activeOrgId}
      onSwitchOrganization={handleSwitchOrg}
      switchingOrg={switchingOrg}
      onOpenProfile={() => router.push('/profile')}
      onOpenSettings={() => router.push(backHref)}
      onSignOut={() => void logout().then(() => router.replace('/login'))}
      promoCard={{
        title: 'Admin-Gated Entitlements',
        description:
          'Restricted services require NexCheck Administrator approval before keys can use them.',
        ctaLabel: 'Browse Catalogue',
        onCtaClick: () => setSection('catalogue'),
        icon: ShieldCheck,
      }}
    >
      {/* Top Executive KPI Strip — No Stat Icons */}
      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <NexStatCard
          label="Active API Keys"
          value={activeKeyCount}
          subtext={`${apiKeys.length} total credentials`}
          accent="navy"
        />
        <NexStatCard
          label="Active Services"
          value={activeEntitlementCount}
          subtext="Admin-approved & active"
          accent="emerald"
        />
        <NexStatCard
          label="Pending Requests"
          value={pendingReqCount}
          subtext="Awaiting admin review"
          accent="amber"
        />
        <NexStatCard
          label="Approved Scopes"
          value={totalApprovedScopes}
          subtext={`Sandbox ${entitlementsData?.allowedScopesByEnvironment.SANDBOX.length ?? 0} · Live ${entitlementsData?.allowedScopesByEnvironment.LIVE.length ?? 0}`}
          accent="blue"
        />
      </div>

      {loading ? (
        <NexCard>
          <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
            Loading organization credentials and service entitlements...
          </div>
        </NexCard>
      ) : !activeOrgId ? (
        <NexCard title="Organization Required">
          <p className="text-xs text-slate-600">
            Create or select an active Business or Banking/Enterprise organization before managing
            API credentials.
          </p>
          <div className="mt-4">
            <NexButton onClick={() => router.push('/organizations')}>Manage Organizations</NexButton>
          </div>
        </NexCard>
      ) : (
        <>
          {/* SECTION 1: API KEYS */}
          {section === 'keys' && (
            <NexCard
              title="Organization API Keys"
              subtitle="API keys can only be assigned scopes from services currently approved and activated by NexCheck Administration."
              action={
                canManageOrgKeys ? (
                  <NexButton icon={Plus} onClick={openCreateKeyModal}>
                    Create API Key
                  </NexButton>
                ) : null
              }
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <NexSearchInput
                  value={keySearch}
                  onChange={setKeySearch}
                  placeholder="Search keys by name, prefix, or scope..."
                  className="w-full sm:w-72"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Filter by environment"
                    value={keyEnvFilter}
                    onChange={(e) => setKeyEnvFilter(e.target.value as '' | ApiEnvironment)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#031E49]"
                  >
                    <option value="">All Environments</option>
                    <option value="SANDBOX">SANDBOX</option>
                    <option value="LIVE">LIVE</option>
                  </select>
                  <select
                    aria-label="Filter by status"
                    value={keyStatusFilter}
                    onChange={(e) => setKeyStatusFilter(e.target.value as '' | ApiKeyStatus)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#031E49]"
                  >
                    <option value="">All Statuses</option>
                    <option value="ACTIVE">Active</option>
                    <option value="SUSPENDED">Suspended</option>
                    <option value="REVOKED">Revoked</option>
                  </select>
                </div>
              </div>

              <NexTable
                headers={[
                  { label: 'Credential' },
                  { label: 'Environment' },
                  { label: 'Authorized Scopes' },
                  { label: 'Usage' },
                  { label: 'Status' },
                  { label: 'Actions', align: 'right' },
                ]}
                isEmpty={filteredKeys.length === 0}
                emptyTitle="No API keys created yet"
                emptyDescription={
                  activeEntitlementCount === 0
                    ? 'Request access to a NexCheck service from the Service Catalogue first. Once approved by an administrator, you can generate scoped API keys.'
                    : 'Click "Create API Key" to generate a scoped credential for your approved services.'
                }
              >
                {filteredKeys.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#031E49]">{row.name}</div>
                      <div className="font-mono text-[11px] text-slate-500">{row.maskedKey}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                          row.environment === 'LIVE'
                            ? 'border-[#0B5ED7]/25 bg-[#0B5ED7]/10 text-[#0B5ED7]'
                            : 'border-slate-200 bg-slate-100 text-slate-700'
                        }`}
                      >
                        {row.environment}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {row.scopes.map((s) => (
                          <span
                            key={s}
                            className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-700"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-slate-600">
                      <div className="font-semibold text-[#031E49]">{row.usageCount} calls</div>
                      <div className="text-[10px] text-slate-400">
                        {row.lastUsedAt
                          ? `Last ${new Date(row.lastUsedAt).toLocaleDateString()}`
                          : 'Never used'}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusPillClasses(row.status)}`}
                      >
                        {formatStatusLabel(row.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <NexButton
                          size="sm"
                          variant="ghost"
                          icon={Eye}
                          onClick={() => void openKeyDetail(row)}
                        >
                          Inspect
                        </NexButton>
                        {row.status !== 'REVOKED' && (
                          <>
                            <NexButton
                              size="sm"
                              variant="secondary"
                              icon={RefreshCw}
                              disabled={busy}
                              onClick={() => void handleRotateKey(row)}
                            >
                              Rotate
                            </NexButton>
                            <NexButton
                              size="sm"
                              variant="ghost"
                              icon={row.status === 'SUSPENDED' ? PlayCircle : PauseCircle}
                              disabled={busy}
                              onClick={() => void handleToggleSuspendKey(row)}
                            >
                              {row.status === 'SUSPENDED' ? 'Resume' : 'Suspend'}
                            </NexButton>
                            <NexButton
                              size="sm"
                              variant="danger"
                              icon={Trash2}
                              disabled={busy}
                              onClick={() => void handleRevokeKey(row)}
                            >
                              Revoke
                            </NexButton>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </NexTable>
            </NexCard>
          )}

          {/* SECTION 2: SERVICE CATALOGUE */}
          {section === 'catalogue' && (
            <NexCard
              title="NexCheck Service Catalogue"
              subtitle="Customers may request access to eligible services. All restricted products require NexCheck internal administrator approval before activation."
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <NexSearchInput
                  value={catSearch}
                  onChange={setCatSearch}
                  placeholder="Search services by name, code, or capability..."
                  className="w-full sm:w-80"
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCatFilter('')}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                      catFilter === ''
                        ? 'bg-[#031E49] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    All ({catalogueData?.services.length ?? 0})
                  </button>
                  {(Object.keys(CATEGORY_LABELS) as ServiceCategory[]).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCatFilter(cat)}
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                        catFilter === cat
                          ? 'bg-[#031E49] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {CATEGORY_LABELS[cat]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {filteredCatalogue.map((svc) => (
                  <div
                    key={svc.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 transition hover:border-slate-300"
                  >
                    <div>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {CATEGORY_LABELS[svc.category]} · {svc.code}
                          </div>
                          <h3 className="mt-0.5 text-sm font-bold text-[#031E49]">{svc.name}</h3>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusPillClasses(
                              svc.availabilityStatus
                            )}`}
                          >
                            {formatStatusLabel(svc.availabilityStatus)}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusPillClasses(
                              svc.entitlement.status
                            )}`}
                          >
                            {formatStatusLabel(svc.entitlement.status)}
                          </span>
                        </div>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">
                        {svc.description}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {svc.availableScopes.map((scope) => (
                          <span
                            key={scope}
                            className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-600"
                          >
                            {scope}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                      <span className="text-[11px] text-slate-500">
                        {!svc.isEligibleForOrganization
                          ? 'Enterprise tier required'
                          : svc.entitlement.status === 'ACTIVE'
                            ? `Active (${svc.entitlement.approvedEnvironments.join(', ')})`
                            : svc.entitlement.status === 'PENDING_APPROVAL'
                              ? 'Pending administrator review'
                              : !svc.isImplemented
                                ? 'Roadmap service (early access request)'
                                : 'Requires NexCheck Admin approval'}
                      </span>

                      {canManageOrgKeys && svc.canRequest && (
                        <NexButton
                          size="sm"
                          variant={svc.isImplemented ? 'primary' : 'secondary'}
                          icon={Send}
                          onClick={() => openRequestModal(svc)}
                        >
                          Request Access
                        </NexButton>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </NexCard>
          )}

          {/* SECTION 3: APPROVED SERVICES & REQUESTS */}
          {section === 'entitlements' && (
            <div className="space-y-5">
              <NexCard
                title="Organization Service Entitlements"
                subtitle="Only ACTIVE entitlements can be used by API keys."
              >
                {entitlementsData && entitlementsData.entitlements.length > 0 ? (
                  <div className="divide-y divide-slate-100">
                    {entitlementsData.entitlements.map((ent) => (
                      <div
                        key={ent.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#031E49]">
                              {ent.serviceName}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusPillClasses(
                                ent.status
                              )}`}
                            >
                              {formatStatusLabel(ent.status)}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                            <span>
                              Environments:{' '}
                              <strong className="text-slate-700">
                                {ent.approvedEnvironments.length > 0
                                  ? ent.approvedEnvironments.join(', ')
                                  : 'None'}
                              </strong>
                            </span>
                            <span>·</span>
                            <span>
                              Scopes:{' '}
                              <span className="font-mono text-slate-700">
                                {ent.approvedScopes.length > 0
                                  ? ent.approvedScopes.join(', ')
                                  : 'None'}
                              </span>
                            </span>
                          </div>
                          {ent.statusReason && (
                            <p className="mt-1 text-[11px] text-slate-500">
                              Admin Note: {ent.statusReason}
                            </p>
                          )}
                        </div>
                        <div className="text-right text-[11px] text-slate-500">
                          <div>Limit: {ent.rateLimitPerMin}/min</div>
                          <div className="text-[10px]">
                            Updated {new Date(ent.updatedAt).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 text-center text-xs text-slate-500">
                    No service entitlements yet. Submit a request from the Service Catalogue.
                  </div>
                )}
              </NexCard>

              <NexCard
                title="Submitted Service Access Requests"
                subtitle="Track administrative review status, information requests, and approval decisions."
              >
                {requests.length > 0 ? (
                  <div className="divide-y divide-slate-100">
                    {requests.map((req) => (
                      <div key={req.id} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#031E49]">
                              {req.service.name}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusPillClasses(
                                req.status
                              )}`}
                            >
                              {formatStatusLabel(req.status)}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-400">
                            {new Date(req.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600">{req.businessJustification}</p>
                        <div className="mt-1.5 flex flex-wrap gap-2 text-[11px] text-slate-500">
                          <span>Environments: {req.requestedEnvironments.join(', ')}</span>
                          <span>·</span>
                          <span>Scopes: {req.requestedScopes.join(', ')}</span>
                        </div>
                        {req.infoRequestedNote && (
                          <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
                            <strong>Admin Info Requested:</strong> {req.infoRequestedNote}
                          </div>
                        )}
                        {req.rejectionReason && (
                          <div className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-800">
                            <strong>Rejection Reason:</strong> {req.rejectionReason}
                          </div>
                        )}
                        {req.reviewNotes && req.status === 'APPROVED' && (
                          <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-700">
                            <strong>Approval Notes:</strong> {req.reviewNotes}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 text-center text-xs text-slate-500">
                    You have not submitted any service access requests yet.
                  </div>
                )}
              </NexCard>
            </div>
          )}

          {/* SECTION 4: AUDIT HISTORY */}
          {section === 'history' && (
            <NexCard
              title="Entitlement Audit History"
              subtitle="Immutable chronological record of all service access requests, approvals, activations, suspensions, and revocations."
            >
              {entitlementsData && entitlementsData.history.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {entitlementsData.history.map((h) => (
                    <div
                      key={h.id}
                      className="flex flex-wrap items-start justify-between gap-2 py-3 first:pt-0 last:pb-0"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#031E49]">
                            {formatStatusLabel(h.action)}
                          </span>
                          <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                            {h.serviceCode}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-600">
                          {h.previousStatus ? `${h.previousStatus} → ${h.nextStatus}` : h.nextStatus}
                          {h.reason ? ` · ${h.reason}` : ''}
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          Actor: {h.actorEmail} ({h.actorRole})
                        </p>
                      </div>
                      <span className="flex items-center gap-1 text-[11px] text-slate-400">
                        <Clock className="h-3 w-3" />
                        {new Date(h.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center text-xs text-slate-500">
                  No entitlement history recorded yet.
                </div>
              )}
            </NexCard>
          )}
        </>
      )}

      {/* MODAL: CREATE API KEY */}
      {createKeyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#031E49]/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#031E49]">Create Scoped API Key</h3>
                <p className="text-[11px] text-slate-500">
                  Only scopes from active administrator-approved services are selectable.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateKeyOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateApiKey} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#031E49]">Key Name</label>
                <input
                  type="text"
                  required
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  placeholder="e.g. Staging Identity Verification Backend"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#031E49] focus:border-[#0B5ED7] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#031E49]">
                  Description (Optional)
                </label>
                <input
                  type="text"
                  value={newKeyDesc}
                  onChange={(e) => setNewKeyDesc(e.target.value)}
                  placeholder="Service or microservice owning this credential"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#031E49] focus:border-[#0B5ED7] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#031E49]">
                  Environment
                </label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  {(['SANDBOX', 'LIVE'] as ApiEnvironment[]).map((env) => {
                    const count = entitlementsData?.allowedScopesByEnvironment[env]?.length ?? 0
                    const liveLocked =
                      env === 'LIVE' && entitlementsData?.organization.canCreateLiveApiKey === false
                    return (
                      <button
                        key={env}
                        type="button"
                        onClick={() => handleChangeNewKeyEnv(env)}
                        className={`rounded-lg border px-3 py-2 text-left text-xs font-semibold transition ${
                          newKeyEnv === env
                            ? 'border-[#031E49] bg-[#031E49]/5 text-[#031E49]'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span>{env}</span>
                          {liveLocked && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-800">
                              KYB/KYC Required
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] font-normal text-slate-500">
                          {liveLocked
                            ? 'Admin KYB & KYC approval required'
                            : `${count} approved scope${count === 1 ? '' : 's'}`}
                        </div>
                      </button>
                    )
                  })}
                </div>
                {newKeyEnv === 'LIVE' &&
                  entitlementsData?.organization.canCreateLiveApiKey === false && (
                    <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900">
                      <div className="font-bold">Live API Key Access Locked</div>
                      <p className="mt-0.5">
                        {entitlementsData.organization.liveApiKeyBlockReason ||
                          'Your company KYB and account KYC must be approved by a NexCheck Administrator before generating Live API keys.'}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-2 text-[10px] font-semibold">
                        <span>
                          Company KYB:{' '}
                          {entitlementsData.organization.verificationStatus.replace(/_/g, ' ')}
                        </span>
                        <span>·</span>
                        <span>
                          Account KYC:{' '}
                          {(entitlementsData.organization.kycStatus || 'PENDING_REVIEW').replace(
                            /_/g,
                            ' '
                          )}
                        </span>
                      </div>
                    </div>
                  )}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#031E49]">
                  Approved Scopes ({newKeyEnv})
                </label>
                {allowedScopesForNewKey.length > 0 ? (
                  <div className="mt-1.5 flex flex-wrap gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                    {allowedScopesForNewKey.map((scope) => {
                      const checked = newKeyScopes.includes(scope)
                      return (
                        <label
                          key={scope}
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[11px] ${
                            checked
                              ? 'border-[#00B16A] bg-[#00B16A]/10 text-[#031E49]'
                              : 'border-slate-200 bg-white text-slate-600'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              toggleScopeSelection(scope, newKeyScopes, setNewKeyScopes)
                            }
                            className="accent-[#00B16A]"
                          />
                          {scope}
                        </label>
                      )
                    })}
                  </div>
                ) : (
                  <div className="mt-1.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    No active services are approved for {newKeyEnv}. Request service access from the
                    Service Catalogue and wait for NexCheck Administrator approval.
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#031E49]">
                  IP Allowlist (Optional, comma-separated)
                </label>
                <input
                  type="text"
                  value={newKeyIps}
                  onChange={(e) => setNewKeyIps(e.target.value)}
                  placeholder="e.g. 102.89.23.14, 41.203.72.10"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#031E49] focus:border-[#0B5ED7] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                <NexButton
                  type="button"
                  variant="secondary"
                  onClick={() => setCreateKeyOpen(false)}
                >
                  Cancel
                </NexButton>
                <NexButton
                  type="submit"
                  loading={busy}
                  disabled={
                    allowedScopesForNewKey.length === 0 ||
                    newKeyScopes.length === 0 ||
                    (newKeyEnv === 'LIVE' &&
                      entitlementsData?.organization.canCreateLiveApiKey === false)
                  }
                >
                  Generate API Key
                </NexButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ONE-TIME SECRET REVEAL */}
      {oneTimeReveal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#031E49]/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
            <div className="flex items-center gap-2 text-[#008751]">
              <CheckCircle2 className="h-5 w-5" />
              <h3 className="text-sm font-bold text-[#031E49]">{oneTimeReveal.title}</h3>
            </div>
            <p className="mt-2 text-xs text-slate-600">{oneTimeReveal.warning}</p>

            <div className="mt-4 rounded-xl border border-slate-200 bg-[#061224] p-3.5">
              <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                <span>One-Time Secret Key</span>
                <span className="font-mono">{oneTimeReveal.keyId}</span>
              </div>
              <div
                data-testid="one-time-api-secret"
                className="mt-2 break-all font-mono text-xs font-semibold text-[#00B16A]"
              >
                {oneTimeReveal.secret}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2">
              <NexButton
                type="button"
                variant="emerald"
                icon={copiedSecret ? Check : Copy}
                onClick={() => void copySecretToClipboard()}
              >
                {copiedSecret ? 'Copied to Clipboard' : 'Copy Secret Key'}
              </NexButton>
              <NexButton type="button" onClick={() => setOneTimeReveal(null)}>
                I Have Saved This Key
              </NexButton>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: INSPECT & EDIT API KEY */}
      {selectedKeyDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#031E49]/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#031E49]">
                  API Key Details — {selectedKeyDetail.apiKey.keyId}
                </h3>
                <p className="font-mono text-[11px] text-slate-500">
                  {selectedKeyDetail.apiKey.maskedKey} ({selectedKeyDetail.apiKey.environment})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedKeyDetail(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveKeyEdits} className="mt-4 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#031E49]">Name</label>
                  <input
                    type="text"
                    required
                    disabled={selectedKeyDetail.apiKey.status === 'REVOKED' || !canManageOrgKeys}
                    value={editKeyName}
                    onChange={(e) => setEditKeyName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-[#031E49]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#031E49]">
                    Description
                  </label>
                  <input
                    type="text"
                    disabled={selectedKeyDetail.apiKey.status === 'REVOKED' || !canManageOrgKeys}
                    value={editKeyDesc}
                    onChange={(e) => setEditKeyDesc(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-[#031E49]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#031E49]">
                  Scopes (Subset of Active {selectedKeyDetail.apiKey.environment} Entitlements)
                </label>
                <div className="mt-1.5 flex flex-wrap gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                  {(
                    entitlementsData?.allowedScopesByEnvironment[
                      selectedKeyDetail.apiKey.environment
                    ] ?? []
                  ).map((scope) => {
                    const checked = editKeyScopes.includes(scope)
                    return (
                      <label
                        key={scope}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-slate-200 bg-white px-2 py-1 font-mono text-[11px]"
                      >
                        <input
                          type="checkbox"
                          disabled={
                            selectedKeyDetail.apiKey.status === 'REVOKED' || !canManageOrgKeys
                          }
                          checked={checked}
                          onChange={() =>
                            toggleScopeSelection(scope, editKeyScopes, setEditKeyScopes)
                          }
                          className="accent-[#00B16A]"
                        />
                        {scope}
                      </label>
                    )
                  })}
                </div>
              </div>

              {selectedKeyDetail.apiKey.status !== 'REVOKED' && canManageOrgKeys && (
                <div className="flex justify-end gap-2">
                  <NexButton type="submit" size="sm" loading={busy}>
                    Save Changes
                  </NexButton>
                </div>
              )}
            </form>

            <div className="mt-5 border-t border-slate-100 pt-4">
              <h4 className="text-xs font-bold text-[#031E49]">Credential Lifecycle Events</h4>
              <div className="mt-2 divide-y divide-slate-100">
                {selectedKeyDetail.events.map((ev) => (
                  <div key={ev.id} className="flex items-center justify-between py-2 text-[11px]">
                    <div>
                      <span className="font-semibold text-[#031E49]">{ev.eventType}</span>
                      {ev.reason && <span className="text-slate-600"> — {ev.reason}</span>}
                      {ev.actorEmail && (
                        <div className="text-[10px] text-slate-400">
                          {ev.actorEmail} ({ev.actorRole})
                        </div>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-400">
                      {new Date(ev.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: REQUEST SERVICE ACCESS */}
      {requestServiceTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#031E49]/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#031E49]">
                  Request Access — {requestServiceTarget.name}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Your request will be reviewed by a NexCheck internal administrator before
                  activation.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRequestServiceTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitAccessRequest} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#031E49]">
                  Requested Environments
                </label>
                <div className="mt-1.5 flex gap-3">
                  {requestServiceTarget.supportedEnvironments.map((env) => (
                    <label
                      key={env}
                      className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[#031E49]"
                    >
                      <input
                        type="checkbox"
                        checked={reqEnvs.includes(env)}
                        onChange={() =>
                          setReqEnvs((prev) =>
                            prev.includes(env)
                              ? prev.filter((item) => item !== env)
                              : [...prev, env]
                          )
                        }
                        className="accent-[#00B16A]"
                      />
                      {env}
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#031E49]">
                  Requested Scopes
                </label>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {requestServiceTarget.availableScopes.map((scope) => (
                    <label
                      key={scope}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[11px]"
                    >
                      <input
                        type="checkbox"
                        checked={reqScopes.includes(scope)}
                        onChange={() => toggleScopeSelection(scope, reqScopes, setReqScopes)}
                        className="accent-[#00B16A]"
                      />
                      {scope}
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#031E49]">
                  Business Justification *
                </label>
                <textarea
                  required
                  minLength={10}
                  rows={3}
                  value={reqJustification}
                  onChange={(e) => setReqJustification(e.target.value)}
                  placeholder="Describe why your organization needs this NexCheck service and how it will be used..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#031E49] focus:border-[#0B5ED7] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#031E49]">
                    Expected Monthly Volume
                  </label>
                  <input
                    type="text"
                    value={reqVolume}
                    onChange={(e) => setReqVolume(e.target.value)}
                    placeholder="e.g. 10,000 requests/mo"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#031E49]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#031E49]">
                    Primary Use Case
                  </label>
                  <input
                    type="text"
                    value={reqUseCase}
                    onChange={(e) => setReqUseCase(e.target.value)}
                    placeholder="e.g. Merchant KYC onboarding"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#031E49]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                <NexButton
                  type="button"
                  variant="secondary"
                  onClick={() => setRequestServiceTarget(null)}
                >
                  Cancel
                </NexButton>
                <NexButton
                  type="submit"
                  loading={busy}
                  disabled={reqEnvs.length === 0 || reqScopes.length === 0}
                >
                  Submit Access Request
                </NexButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </WorkspaceShell>
  )
}
