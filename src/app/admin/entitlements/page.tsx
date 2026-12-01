'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  Ban,
  Building2,
  CheckCircle2,
  Clock,
  Edit3,
  HelpCircle,
  Layers,
  Loader2,
  PauseCircle,
  PlayCircle,
  Plus,
  RotateCcw,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react'
import { AdminShell } from '@/components/layout/admin-shell'
import {
  NexButton,
  NexCard,
  NexSearchInput,
  NexStatCard,
  NexTable,
} from '@/components/ui/design-system'
import { useAuth } from '@/context/auth-context'
import { useToast } from '@/context/toast-context'
import { ApiClientError, adminApi, adminEntitlementsApi } from '@/lib/api'
import type {
  AccessRequestStatus,
  AdminEntitlementsOverviewData,
  AdminOrgEntitlementRecord,
  AdminServiceCatalogItem,
  ApiEnvironment,
  EntitlementAuditHistoryItem,
  SafeApiKeyItem,
  ServiceAccessRequestItem,
  ServiceAvailabilityStatus,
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

function fmtStatus(s: string) {
  return s
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

function statusPill(status: string): string {
  switch (status) {
    case 'AVAILABLE':
    case 'ACTIVE':
    case 'APPROVED':
      return 'border-[#00B16A]/25 bg-[#00B16A]/10 text-[#008751]'
    case 'PENDING_REVIEW':
    case 'PENDING_APPROVAL':
    case 'INFO_REQUESTED':
    case 'COMING_SOON':
    case 'UNDER_DEVELOPMENT':
      return 'border-amber-200 bg-amber-50 text-amber-800'
    case 'SUSPENDED':
    case 'TEMPORARILY_UNAVAILABLE':
      return 'border-orange-200 bg-orange-50 text-orange-800'
    case 'REJECTED':
    case 'REVOKED':
    case 'DISABLED':
      return 'border-red-200 bg-red-50 text-red-700'
    default:
      return 'border-slate-200 bg-slate-100 text-slate-600'
  }
}

export default function AdminEntitlementsPage() {
  const { permissions } = useAuth()
  const { push: pushToast } = useToast()
  const showToast = useCallback(
    (opts: { type: 'success' | 'error' | 'info' | 'warning'; title: string; message: string }) => {
      pushToast(opts.type, opts.message, opts.title)
    },
    [pushToast]
  )

  const canApprove = permissions.includes('admin:entitlements:approve')
  const canManageEnt = permissions.includes('admin:entitlements:manage')
  const canManageSvc = permissions.includes('admin:services:manage')

  const [tab, setTab] = useState<'queue' | 'organizations' | 'catalogue' | 'history'>('queue')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const [overview, setOverview] = useState<AdminEntitlementsOverviewData | null>(null)
  const [requests, setRequests] = useState<ServiceAccessRequestItem[]>([])
  const [reqStatusFilter, setReqStatusFilter] = useState<'' | AccessRequestStatus>('PENDING_REVIEW')
  const [reqSearch, setReqSearch] = useState('')

  const [catalogue, setCatalogue] = useState<AdminServiceCatalogItem[]>([])
  const [catSearch, setCatSearch] = useState('')

  const [orgList, setOrgList] = useState<
    Array<{ id: string; legalName: string; tradingName: string | null; kind: string; status: string }>
  >([])
  const [selectedOrgId, setSelectedOrgId] = useState<string>('')
  const [orgDetail, setOrgDetail] = useState<{
    organization: {
      id: string
      legalName: string
      tradingName: string | null
      kind: string
      status: string
      verificationStatus: string
      officialEmail: string
    }
    entitlements: AdminOrgEntitlementRecord[]
    requests: ServiceAccessRequestItem[]
    apiKeys: SafeApiKeyItem[]
    history: EntitlementAuditHistoryItem[]
  } | null>(null)

  // Approve Request Modal
  const [approveTarget, setApproveTarget] = useState<ServiceAccessRequestItem | null>(null)
  const [approveScopes, setApproveScopes] = useState<string[]>([])
  const [approveEnvs, setApproveEnvs] = useState<ApiEnvironment[]>(['SANDBOX'])
  const [approveActivateNow, setApproveActivateNow] = useState(true)
  const [approveNotes, setApproveNotes] = useState('')

  // Reject / Request Info Modal
  const [reasonModal, setReasonModal] = useState<{
    kind: 'REJECT_REQUEST' | 'REQUEST_INFO' | 'SUSPEND_ENT' | 'REVOKE_ENT'
    targetId: string
    title: string
    subtitle: string
    ctaLabel: string
  } | null>(null)
  const [reasonInput, setReasonInput] = useState('')

  // Direct Assign Entitlement Modal
  const [assignModalOpen, setAssignModalOpen] = useState(false)
  const [assignServiceCode, setAssignServiceCode] = useState('nin_verification')
  const [assignEnvs, setAssignEnvs] = useState<ApiEnvironment[]>(['SANDBOX'])
  const [assignActivateNow, setAssignActivateNow] = useState(true)
  const [assignNotes, setAssignNotes] = useState('')

  // Edit Service Catalogue Modal
  const [editServiceTarget, setEditServiceTarget] = useState<AdminServiceCatalogItem | null>(null)
  const [editSvcStatus, setEditSvcStatus] = useState<ServiceAvailabilityStatus>('COMING_SOON')
  const [editSvcRateLimit, setEditSvcRateLimit] = useState(60)
  const [editSvcRequiresKyb, setEditSvcRequiresKyb] = useState(false)

  // Bulk Manage state
  const [bulkCodes, setBulkCodes] = useState<string[]>([])
  const [bulkAction, setBulkAction] = useState<'ASSIGN_ACTIVE' | 'SUSPEND' | 'REVOKE'>('SUSPEND')
  const [bulkReason, setBulkReason] = useState('')

  const loadCoreData = useCallback(async () => {
    setLoading(true)
    try {
      const [ov, reqRes, catRes, orgsRes] = await Promise.all([
        adminEntitlementsApi.getOverview(),
        adminEntitlementsApi.listAccessRequests({
          status: reqStatusFilter || undefined,
          search: reqSearch.trim() || undefined,
          limit: 50,
        }),
        adminEntitlementsApi.listCatalogue({ search: catSearch.trim() || undefined }),
        adminApi.listOrganizations(),
      ])
      setOverview(ov)
      setRequests(reqRes.requests)
      setCatalogue(catRes.services)
      const mappedOrgs = orgsRes.map((o) => ({
        id: o.id,
        legalName: o.legalName,
        tradingName: o.tradingName,
        kind: o.kind,
        status: o.status,
      }))
      setOrgList(mappedOrgs)
      if (!selectedOrgId && mappedOrgs.length > 0) {
        setSelectedOrgId(mappedOrgs[0].id)
      }
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Load Failed',
        message: err instanceof ApiClientError ? err.message : 'Unable to load service access data.',
      })
    } finally {
      setLoading(false)
    }
  }, [reqStatusFilter, reqSearch, catSearch, selectedOrgId, showToast])

  useEffect(() => {
    void loadCoreData()
  }, [loadCoreData])

  const loadSelectedOrg = useCallback(
    async (orgId: string) => {
      if (!orgId) {
        setOrgDetail(null)
        return
      }
      try {
        const res = await adminEntitlementsApi.getOrganizationEntitlements(orgId)
        setOrgDetail(res)
      } catch (err) {
        showToast({
          type: 'error',
          title: 'Organization Load Failed',
          message: err instanceof ApiClientError ? err.message : 'Unable to fetch org entitlements.',
        })
      }
    },
    [showToast]
  )

  useEffect(() => {
    if (selectedOrgId) {
      void loadSelectedOrg(selectedOrgId)
    }
  }, [selectedOrgId, loadSelectedOrg])

  const openApproveModal = (req: ServiceAccessRequestItem) => {
    setApproveTarget(req)
    setApproveScopes(
      req.requestedScopes.length > 0 ? [...req.requestedScopes] : [...(req.service.availableScopes ?? [])]
    )
    setApproveEnvs(
      req.requestedEnvironments.length > 0 ? [...req.requestedEnvironments] : ['SANDBOX']
    )
    setApproveActivateNow(req.service.isImplemented && req.service.availabilityStatus === 'AVAILABLE')
    setApproveNotes('')
  }

  const handleConfirmApprove = async (e: FormEvent) => {
    e.preventDefault()
    if (!approveTarget) return
    setBusy(true)
    try {
      const res = await adminEntitlementsApi.approveRequest(approveTarget.id, {
        approvedScopes: approveScopes,
        approvedEnvironments: approveEnvs,
        activateImmediately: approveActivateNow,
        adminNotes: approveNotes.trim() || undefined,
      })
      showToast({
        type: 'success',
        title: 'Request Approved',
        message: `${approveTarget.service.name} is now ${res.entitlement.status} for ${approveTarget.organization?.legalName ?? 'organization'}.`,
      })
      setApproveTarget(null)
      await loadCoreData()
      if (selectedOrgId) await loadSelectedOrg(selectedOrgId)
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Approval Failed',
        message: err instanceof ApiClientError ? err.message : 'Could not approve service request.',
      })
    } finally {
      setBusy(false)
    }
  }

  const handleConfirmReasonAction = async (e: FormEvent) => {
    e.preventDefault()
    if (!reasonModal) return
    setBusy(true)
    try {
      if (reasonModal.kind === 'REJECT_REQUEST') {
        await adminEntitlementsApi.rejectRequest(reasonModal.targetId, { reason: reasonInput.trim() })
        showToast({ type: 'warning', title: 'Request Rejected', message: 'Organization has been notified.' })
      } else if (reasonModal.kind === 'REQUEST_INFO') {
        await adminEntitlementsApi.requestMoreInfo(reasonModal.targetId, { note: reasonInput.trim() })
        showToast({ type: 'info', title: 'Information Requested', message: 'Prompt sent to organization.' })
      } else if (reasonModal.kind === 'SUSPEND_ENT') {
        await adminEntitlementsApi.suspendEntitlement(reasonModal.targetId, reasonInput.trim())
        showToast({
          type: 'warning',
          title: 'Entitlement Suspended',
          message: 'API calls to this service are immediately blocked for this organization.',
        })
      } else if (reasonModal.kind === 'REVOKE_ENT') {
        await adminEntitlementsApi.revokeEntitlement(reasonModal.targetId, reasonInput.trim())
        showToast({
          type: 'warning',
          title: 'Entitlement Revoked',
          message: 'Service scopes and access permanently revoked.',
        })
      }
      setReasonModal(null)
      setReasonInput('')
      await loadCoreData()
      if (selectedOrgId) await loadSelectedOrg(selectedOrgId)
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Action Failed',
        message: err instanceof ApiClientError ? err.message : 'Operation failed.',
      })
    } finally {
      setBusy(false)
    }
  }

  const handleLifecycleTransition = async (entitlementId: string, action: 'ACTIVATE' | 'RESTORE') => {
    setBusy(true)
    try {
      if (action === 'ACTIVATE') {
        await adminEntitlementsApi.activateEntitlement(entitlementId, 'Activated by NexCheck Administrator')
      } else {
        await adminEntitlementsApi.restoreEntitlement(entitlementId, 'Restored by NexCheck Administrator')
      }
      showToast({
        type: 'success',
        title: action === 'ACTIVATE' ? 'Entitlement Activated' : 'Entitlement Restored',
        message: 'Organization can now call this service with authorized API keys.',
      })
      await loadCoreData()
      if (selectedOrgId) await loadSelectedOrg(selectedOrgId)
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Transition Failed',
        message: err instanceof ApiClientError ? err.message : 'Unable to update entitlement.',
      })
    } finally {
      setBusy(false)
    }
  }

  const handleDirectAssign = async (e: FormEvent) => {
    e.preventDefault()
    if (!selectedOrgId) return
    setBusy(true)
    try {
      const svc = catalogue.find((s) => s.code === assignServiceCode)
      await adminEntitlementsApi.assignEntitlement({
        organizationId: selectedOrgId,
        serviceCode: assignServiceCode,
        approvedScopes: svc?.availableScopes,
        approvedEnvironments: assignEnvs,
        activateImmediately: assignActivateNow,
        adminNotes: assignNotes.trim() || undefined,
      })
      showToast({
        type: 'success',
        title: 'Service Assigned',
        message: `${svc?.name ?? assignServiceCode} assigned to organization.`,
      })
      setAssignModalOpen(false)
      setAssignNotes('')
      await loadCoreData()
      await loadSelectedOrg(selectedOrgId)
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Assignment Failed',
        message: err instanceof ApiClientError ? err.message : 'Could not assign service.',
      })
    } finally {
      setBusy(false)
    }
  }

  const handleBulkSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!selectedOrgId || bulkCodes.length === 0) return
    setBusy(true)
    try {
      const res = await adminEntitlementsApi.bulkManageEntitlements({
        organizationId: selectedOrgId,
        serviceCodes: bulkCodes,
        action: bulkAction,
        approvedEnvironments: ['SANDBOX'],
        reason: bulkReason.trim(),
      })
      const okCount = res.results.filter((r) => r.ok).length
      showToast({
        type: okCount === res.results.length ? 'success' : 'warning',
        title: 'Bulk Operation Complete',
        message: `${okCount}/${res.results.length} service entitlement updates succeeded.`,
      })
      setBulkCodes([])
      setBulkReason('')
      await loadCoreData()
      await loadSelectedOrg(selectedOrgId)
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Bulk Action Failed',
        message: err instanceof ApiClientError ? err.message : 'Bulk update failed.',
      })
    } finally {
      setBusy(false)
    }
  }

  const openEditService = (svc: AdminServiceCatalogItem) => {
    setEditServiceTarget(svc)
    setEditSvcStatus(svc.availabilityStatus)
    setEditSvcRateLimit(svc.defaultRateLimitPerMin)
    setEditSvcRequiresKyb(svc.requiresKybApproved)
  }

  const handleSaveService = async (e: FormEvent) => {
    e.preventDefault()
    if (!editServiceTarget) return
    setBusy(true)
    try {
      await adminEntitlementsApi.updateService(editServiceTarget.id, {
        availabilityStatus: editSvcStatus,
        defaultRateLimitPerMin: editSvcRateLimit,
        requiresKybApproved: editSvcRequiresKyb,
      })
      showToast({
        type: 'success',
        title: 'Service Updated',
        message: `${editServiceTarget.name} catalogue settings saved.`,
      })
      setEditServiceTarget(null)
      await loadCoreData()
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Catalogue Update Blocked',
        message: err instanceof ApiClientError ? err.message : 'Could not update service.',
      })
    } finally {
      setBusy(false)
    }
  }

  const metrics = overview?.metrics

  return (
    <AdminShell
      title="Service Access Control & Entitlements"
      subtitle="Review customer access requests, approve restricted API services, manage organization entitlements, and govern the NexCheck service catalogue."
      requiredPermission="admin:entitlements:read"
    >
      {/* Executive Sparkline KPI Strip — No Stat Icons */}
      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <NexStatCard
          label="Pending Approvals"
          value={metrics?.pendingRequests ?? 0}
          subtext={`${metrics?.infoRequestedCount ?? 0} awaiting customer info`}
          accent="amber"
        />
        <NexStatCard
          label="Active Entitlements"
          value={metrics?.activeEntitlements ?? 0}
          subtext={`${metrics?.suspendedEntitlements ?? 0} suspended · ${metrics?.revokedEntitlements ?? 0} revoked`}
          accent="emerald"
        />
        <NexStatCard
          label="Active API Keys"
          value={metrics?.activeApiKeys ?? 0}
          subtext={`${metrics?.suspendedApiKeys ?? 0} suspended · ${metrics?.revokedApiKeys ?? 0} revoked`}
          accent="navy"
        />
        <NexStatCard
          label="Operational Services"
          value={`${metrics?.availableServices ?? 0} / ${metrics?.totalServices ?? 0}`}
          subtext={`${metrics?.roadmapServices ?? 0} roadmap (unimplemented)`}
          accent="blue"
        />
      </div>

      {/* Navigation Tabs */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'queue', label: 'Approval Queue', icon: ShieldCheck },
            { id: 'organizations', label: 'Organization Entitlements', icon: Building2 },
            { id: 'catalogue', label: 'Service Catalogue Admin', icon: Layers },
            { id: 'history', label: 'Audit Trail', icon: Clock },
          ] as const
        ).map((item) => {
          const Icon = item.icon
          const active = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? 'bg-[#031E49] text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-[#031E49]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          )
        })}
      </div>

      {loading && !overview ? (
        <NexCard>
          <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
            Loading Service Access Control workspace...
          </div>
        </NexCard>
      ) : (
        <>
          {/* TAB 1: APPROVAL QUEUE */}
          {tab === 'queue' && (
            <NexCard
              title="Service Access Approval Queue"
              subtitle="Customers cannot self-activate restricted services. Approve, request compliance clarifications, or reject requests below."
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <NexSearchInput
                  value={reqSearch}
                  onChange={setReqSearch}
                  placeholder="Search by organization or service..."
                  className="w-full sm:w-72"
                />
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { val: 'PENDING_REVIEW', label: 'Pending Review' },
                      { val: 'INFO_REQUESTED', label: 'Info Requested' },
                      { val: 'APPROVED', label: 'Approved' },
                      { val: 'REJECTED', label: 'Rejected' },
                      { val: '', label: 'All' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.val || 'ALL'}
                      type="button"
                      onClick={() => setReqStatusFilter(f.val)}
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                        reqStatusFilter === f.val
                          ? 'bg-[#031E49] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <NexTable
                headers={[
                  { label: 'Organization' },
                  { label: 'Requested Service' },
                  { label: 'Justification & Scopes' },
                  { label: 'Status' },
                  { label: 'Admin Decision', align: 'right' },
                ]}
                isEmpty={requests.length === 0}
                emptyTitle="No service access requests matching this filter"
                emptyDescription="Requests submitted by Business and Enterprise organizations will appear here for review."
              >
                {requests.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#031E49]">
                        {r.organization?.tradingName || r.organization?.legalName || 'Organization'}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {r.organization?.kind?.replace(/_/g, ' ')} · KYB:{' '}
                        {r.organization?.verificationStatus}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#031E49]">{r.service.name}</div>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <span className="font-mono text-[10px] text-slate-500">
                          {r.service.code}
                        </span>
                        <span
                          className={`rounded-full border px-1.5 py-0.2 text-[9px] font-semibold ${statusPill(
                            r.service.availabilityStatus
                          )}`}
                        >
                          {fmtStatus(r.service.availabilityStatus)}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="max-w-xs">
                        <p className="line-clamp-2 text-[11px] text-slate-600">
                          {r.businessJustification}
                        </p>
                        <div className="mt-1 text-[10px] text-slate-500">
                          Env: <strong>{r.requestedEnvironments.join(', ')}</strong> · Scopes:{' '}
                          <span className="font-mono">{r.requestedScopes.join(', ')}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusPill(
                          r.status
                        )}`}
                      >
                        {fmtStatus(r.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {canApprove &&
                      (r.status === 'PENDING_REVIEW' || r.status === 'INFO_REQUESTED') ? (
                        <div className="flex items-center justify-end gap-1">
                          <NexButton
                            size="sm"
                            variant="emerald"
                            icon={CheckCircle2}
                            disabled={busy}
                            onClick={() => openApproveModal(r)}
                          >
                            Approve
                          </NexButton>
                          <NexButton
                            size="sm"
                            variant="secondary"
                            icon={HelpCircle}
                            disabled={busy}
                            onClick={() => {
                              setReasonInput('')
                              setReasonModal({
                                kind: 'REQUEST_INFO',
                                targetId: r.id,
                                title: `Request More Info — ${r.service.name}`,
                                subtitle: `Specify what additional compliance or technical details ${r.organization?.legalName} must supply.`,
                                ctaLabel: 'Send Info Request',
                              })
                            }}
                          >
                            Info
                          </NexButton>
                          <NexButton
                            size="sm"
                            variant="danger"
                            icon={XCircle}
                            disabled={busy}
                            onClick={() => {
                              setReasonInput('')
                              setReasonModal({
                                kind: 'REJECT_REQUEST',
                                targetId: r.id,
                                title: `Reject Request — ${r.service.name}`,
                                subtitle:
                                  'Provide a clear mandatory reason for declining this request.',
                                ctaLabel: 'Confirm Rejection',
                              })
                            }}
                          >
                            Reject
                          </NexButton>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400">
                          {r.reviewedBy ? `By ${r.reviewedBy.fullName}` : '—'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </NexTable>
            </NexCard>
          )}

          {/* TAB 2: ORGANIZATION ENTITLEMENTS & BULK MANAGEMENT */}
          {tab === 'organizations' && (
            <div className="space-y-5">
              <NexCard
                title="Organization Service Entitlements"
                subtitle="Inspect and control every service granted to an organization. Suspending or revoking an entitlement blocks API calls immediately."
                action={
                  canManageEnt && selectedOrgId ? (
                    <NexButton icon={Plus} onClick={() => setAssignModalOpen(true)}>
                      Assign Service
                    </NexButton>
                  ) : null
                }
              >
                <div className="mb-4 flex flex-wrap items-center gap-3">
                  <label className="text-xs font-semibold text-[#031E49]">
                    Select Organization:
                  </label>
                  <select
                    aria-label="Select organization"
                    value={selectedOrgId}
                    onChange={(e) => setSelectedOrgId(e.target.value)}
                    className="min-w-[260px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#031E49]"
                  >
                    {orgList.map((org) => (
                      <option key={org.id} value={org.id}>
                        {org.tradingName || org.legalName} ({org.kind.replace(/_/g, ' ')})
                      </option>
                    ))}
                  </select>
                </div>

                {orgDetail ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs sm:grid-cols-4">
                      <div>
                        <span className="text-[10px] uppercase text-slate-400">Legal Entity</span>
                        <div className="font-bold text-[#031E49]">
                          {orgDetail.organization.legalName}
                        </div>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase text-slate-400">Account Tier</span>
                        <div className="font-semibold text-slate-700">
                          {orgDetail.organization.kind.replace(/_/g, ' ')}
                        </div>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase text-slate-400">KYB Status</span>
                        <div className="font-semibold text-slate-700">
                          {orgDetail.organization.verificationStatus}
                        </div>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase text-slate-400">
                          API Keys Issued
                        </span>
                        <div className="font-semibold text-slate-700">
                          {orgDetail.apiKeys.length} (
                          {orgDetail.apiKeys.filter((k) => k.status === 'ACTIVE').length} active)
                        </div>
                      </div>
                    </div>

                    {orgDetail.entitlements.length > 0 ? (
                      <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                        {orgDetail.entitlements.map((ent) => (
                          <div
                            key={ent.id}
                            className="flex flex-wrap items-center justify-between gap-3 p-3.5"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-[#031E49]">
                                  {ent.service.name}
                                </span>
                                <span
                                  className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusPill(
                                    ent.status
                                  )}`}
                                >
                                  {fmtStatus(ent.status)}
                                </span>
                              </div>
                              <div className="mt-1 text-[11px] text-slate-500">
                                Env:{' '}
                                <strong>
                                  {ent.approvedEnvironments.join(', ') || 'None'}
                                </strong>{' '}
                                · Scopes:{' '}
                                <span className="font-mono">
                                  {ent.approvedScopes.join(', ') || 'None'}
                                </span>
                              </div>
                              {ent.statusReason && (
                                <div className="mt-0.5 text-[11px] text-slate-500">
                                  Note: {ent.statusReason}
                                </div>
                              )}
                            </div>

                            {canManageEnt && (
                              <div className="flex flex-wrap items-center gap-1.5">
                                {ent.status === 'APPROVED' && (
                                  <NexButton
                                    size="sm"
                                    variant="emerald"
                                    icon={PlayCircle}
                                    disabled={busy}
                                    onClick={() => void handleLifecycleTransition(ent.id, 'ACTIVATE')}
                                  >
                                    Activate
                                  </NexButton>
                                )}
                                {ent.status === 'ACTIVE' && (
                                  <NexButton
                                    size="sm"
                                    variant="secondary"
                                    icon={PauseCircle}
                                    disabled={busy}
                                    onClick={() => {
                                      setReasonInput('')
                                      setReasonModal({
                                        kind: 'SUSPEND_ENT',
                                        targetId: ent.id,
                                        title: `Suspend ${ent.service.name}`,
                                        subtitle:
                                          'Provide a mandatory reason. API keys calling this service will immediately receive 403 SERVICE_NOT_ENTITLED.',
                                        ctaLabel: 'Suspend Entitlement',
                                      })
                                    }}
                                  >
                                    Suspend
                                  </NexButton>
                                )}
                                {ent.status === 'SUSPENDED' && (
                                  <NexButton
                                    size="sm"
                                    variant="emerald"
                                    icon={RotateCcw}
                                    disabled={busy}
                                    onClick={() => void handleLifecycleTransition(ent.id, 'RESTORE')}
                                  >
                                    Restore
                                  </NexButton>
                                )}
                                {ent.status !== 'REVOKED' && (
                                  <NexButton
                                    size="sm"
                                    variant="danger"
                                    icon={Ban}
                                    disabled={busy}
                                    onClick={() => {
                                      setReasonInput('')
                                      setReasonModal({
                                        kind: 'REVOKE_ENT',
                                        targetId: ent.id,
                                        title: `Revoke ${ent.service.name}`,
                                        subtitle:
                                          'Provide a mandatory reason. Approved scopes and environments will be cleared immediately.',
                                        ctaLabel: 'Revoke Access',
                                      })
                                    }}
                                  >
                                    Revoke
                                  </NexButton>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500">
                        This organization has no service entitlements assigned yet.
                      </div>
                    )}

                    {/* Bulk Management Panel */}
                    {canManageEnt && (
                      <form
                        onSubmit={handleBulkSubmit}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                      >
                        <h4 className="text-xs font-bold text-[#031E49]">
                          Bulk Entitlement Controls
                        </h4>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Apply an audited bulk action across multiple implemented services for this
                          organization.
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {catalogue
                            .filter((s) => s.isImplemented)
                            .map((svc) => {
                              const selected = bulkCodes.includes(svc.code)
                              return (
                                <label
                                  key={svc.code}
                                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                                    selected
                                      ? 'border-[#031E49] bg-[#031E49] text-white'
                                      : 'border-slate-200 bg-white text-slate-700'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={selected}
                                    onChange={() =>
                                      setBulkCodes((prev) =>
                                        prev.includes(svc.code)
                                          ? prev.filter((c) => c !== svc.code)
                                          : [...prev, svc.code]
                                      )
                                    }
                                    className="hidden"
                                  />
                                  {svc.name}
                                </label>
                              )
                            })}
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <select
                            aria-label="Bulk action"
                            value={bulkAction}
                            onChange={(e) =>
                              setBulkAction(
                                e.target.value as 'ASSIGN_ACTIVE' | 'SUSPEND' | 'REVOKE'
                              )
                            }
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#031E49]"
                          >
                            <option value="ASSIGN_ACTIVE">Assign & Activate (Sandbox)</option>
                            <option value="SUSPEND">Suspend Selected</option>
                            <option value="REVOKE">Revoke Selected</option>
                          </select>
                          <input
                            type="text"
                            required
                            minLength={5}
                            value={bulkReason}
                            onChange={(e) => setBulkReason(e.target.value)}
                            placeholder="Mandatory audit reason (min 5 chars)..."
                            className="min-w-[240px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-[#031E49]"
                          />
                          <NexButton
                            type="submit"
                            size="sm"
                            loading={busy}
                            disabled={bulkCodes.length === 0 || bulkReason.trim().length < 5}
                          >
                            Apply Bulk Action
                          </NexButton>
                        </div>
                      </form>
                    )}
                  </div>
                ) : null}
              </NexCard>
            </div>
          )}

          {/* TAB 3: SERVICE CATALOGUE ADMIN */}
          {tab === 'catalogue' && (
            <NexCard
              title="NexCheck Service Catalogue Governance"
              subtitle="Implementation integrity enforced: unimplemented roadmap services cannot be marked AVAILABLE."
            >
              <div className="mb-4">
                <NexSearchInput
                  value={catSearch}
                  onChange={setCatSearch}
                  placeholder="Search 28 NexCheck services..."
                  className="w-full sm:w-80"
                />
              </div>

              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {catalogue.map((svc) => (
                  <div
                    key={svc.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-3.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[#031E49]">{svc.name}</span>
                        <span className="font-mono text-[10px] text-slate-400">{svc.code}</span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusPill(
                            svc.availabilityStatus
                          )}`}
                        >
                          {fmtStatus(svc.availabilityStatus)}
                        </span>
                        <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] text-slate-600">
                          {svc.isImplemented ? 'Backend Implemented' : 'Not Yet Implemented'}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {CATEGORY_LABELS[svc.category]} · Scopes:{' '}
                        <span className="font-mono">{svc.availableScopes.join(', ')}</span> · Rate:{' '}
                        {svc.defaultRateLimitPerMin}/min · Entitlements:{' '}
                        {svc._count?.entitlements ?? 0}
                      </p>
                    </div>
                    {canManageSvc && (
                      <NexButton
                        size="sm"
                        variant="secondary"
                        icon={Edit3}
                        onClick={() => openEditService(svc)}
                      >
                        Configure
                      </NexButton>
                    )}
                  </div>
                ))}
              </div>
            </NexCard>
          )}

          {/* TAB 4: AUDIT TRAIL */}
          {tab === 'history' && (
            <NexCard
              title="Recent Entitlement Audit Trail"
              subtitle="Every administrative approval, activation, suspension, restoration, and revocation across the platform."
            >
              {overview && overview.recentHistory.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {overview.recentHistory.map((h) => (
                    <div
                      key={h.id}
                      className="flex flex-wrap items-start justify-between gap-2 py-3 first:pt-0 last:pb-0"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#031E49]">
                            {fmtStatus(h.action)}
                          </span>
                          <span className="font-mono text-[10px] text-slate-500">
                            {h.serviceCode}
                          </span>
                          {h.organization && (
                            <span className="text-[11px] text-slate-600">
                              · {h.organization.tradingName || h.organization.legalName}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-600">
                          {h.previousStatus ? `${h.previousStatus} → ${h.nextStatus}` : h.nextStatus}
                          {h.reason ? ` — ${h.reason}` : ''}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          Actor: {h.actorEmail} ({h.actorRole})
                        </p>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {new Date(h.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center text-xs text-slate-500">
                  No entitlement audit records yet.
                </div>
              )}
            </NexCard>
          )}
        </>
      )}

      {/* MODAL: APPROVE ACCESS REQUEST */}
      {approveTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#031E49]/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#031E49]">
                  Approve Access — {approveTarget.service.name}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Organization: {approveTarget.organization?.legalName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setApproveTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmApprove} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#031E49]">
                  Approved Environments
                </label>
                <div className="mt-1.5 flex gap-3">
                  {(['SANDBOX', 'LIVE'] as ApiEnvironment[]).map((env) => (
                    <label key={env} className="inline-flex items-center gap-1.5 text-xs">
                      <input
                        type="checkbox"
                        checked={approveEnvs.includes(env)}
                        onChange={() =>
                          setApproveEnvs((prev) =>
                            prev.includes(env) ? prev.filter((e) => e !== env) : [...prev, env]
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
                  Approved Scopes
                </label>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {(approveTarget.service.availableScopes ?? approveTarget.requestedScopes).map(
                    (scope) => (
                      <label
                        key={scope}
                        className="inline-flex items-center gap-1.5 rounded border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[11px]"
                      >
                        <input
                          type="checkbox"
                          checked={approveScopes.includes(scope)}
                          onChange={() =>
                            setApproveScopes((prev) =>
                              prev.includes(scope)
                                ? prev.filter((s) => s !== scope)
                                : [...prev, scope]
                            )
                          }
                          className="accent-[#00B16A]"
                        />
                        {scope}
                      </label>
                    )
                  )}
                </div>
              </div>

              <label className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                <input
                  type="checkbox"
                  checked={approveActivateNow}
                  disabled={!approveTarget.service.isImplemented}
                  onChange={(e) => setApproveActivateNow(e.target.checked)}
                  className="mt-0.5 accent-[#00B16A]"
                />
                <span>
                  <strong className="text-[#031E49]">Activate Immediately</strong>
                  <span className="block text-[11px] text-slate-500">
                    {approveTarget.service.isImplemented
                      ? 'Uncheck to approve first and activate later in a second step.'
                      : 'Disabled: this service is not yet implemented and can only be pre-approved (APPROVED).'}
                  </span>
                </span>
              </label>

              <div>
                <label className="block text-[11px] font-semibold text-[#031E49]">
                  Admin Approval Notes
                </label>
                <textarea
                  rows={2}
                  value={approveNotes}
                  onChange={(e) => setApproveNotes(e.target.value)}
                  placeholder="Optional compliance review note..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#031E49]"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <NexButton
                  type="button"
                  variant="secondary"
                  onClick={() => setApproveTarget(null)}
                >
                  Cancel
                </NexButton>
                <NexButton
                  type="submit"
                  variant="emerald"
                  loading={busy}
                  disabled={approveEnvs.length === 0 || approveScopes.length === 0}
                >
                  {approveActivateNow ? 'Approve & Activate' : 'Approve Entitlement'}
                </NexButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: MANDATORY REASON (REJECT / INFO / SUSPEND / REVOKE) */}
      {reasonModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#031E49]/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-[#031E49]">{reasonModal.title}</h3>
              <button
                type="button"
                onClick={() => setReasonModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-600">{reasonModal.subtitle}</p>
            <form onSubmit={handleConfirmReasonAction} className="mt-3 space-y-3">
              <textarea
                required
                minLength={5}
                rows={3}
                value={reasonInput}
                onChange={(e) => setReasonInput(e.target.value)}
                placeholder="Enter clear administrative reason (minimum 5 characters)..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#031E49]"
              />
              <div className="flex justify-end gap-2">
                <NexButton
                  type="button"
                  variant="secondary"
                  onClick={() => setReasonModal(null)}
                >
                  Cancel
                </NexButton>
                <NexButton
                  type="submit"
                  variant={reasonModal.kind === 'REQUEST_INFO' ? 'primary' : 'danger'}
                  loading={busy}
                  disabled={reasonInput.trim().length < 5}
                >
                  {reasonModal.ctaLabel}
                </NexButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: DIRECT ASSIGN ENTITLEMENT */}
      {assignModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#031E49]/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-[#031E49]">Assign Service to Organization</h3>
              <button
                type="button"
                onClick={() => setAssignModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleDirectAssign} className="mt-4 space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#031E49]">Service</label>
                <select
                  value={assignServiceCode}
                  onChange={(e) => {
                    const code = e.target.value
                    setAssignServiceCode(code)
                    const svc = catalogue.find((s) => s.code === code)
                    setAssignActivateNow(Boolean(svc?.isImplemented))
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#031E49]"
                >
                  {catalogue.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.name} ({fmtStatus(s.availabilityStatus)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#031E49]">
                  Environments
                </label>
                <div className="mt-1 flex gap-3">
                  {(['SANDBOX', 'LIVE'] as ApiEnvironment[]).map((env) => (
                    <label key={env} className="inline-flex items-center gap-1.5 text-xs">
                      <input
                        type="checkbox"
                        checked={assignEnvs.includes(env)}
                        onChange={() =>
                          setAssignEnvs((prev) =>
                            prev.includes(env) ? prev.filter((e) => e !== env) : [...prev, env]
                          )
                        }
                        className="accent-[#00B16A]"
                      />
                      {env}
                    </label>
                  ))}
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={assignActivateNow}
                  onChange={(e) => setAssignActivateNow(e.target.checked)}
                  className="accent-[#00B16A]"
                />
                Activate immediately (only allowed for implemented AVAILABLE services)
              </label>

              <div>
                <label className="block text-[11px] font-semibold text-[#031E49]">Admin Notes</label>
                <input
                  type="text"
                  value={assignNotes}
                  onChange={(e) => setAssignNotes(e.target.value)}
                  placeholder="Optional reason for direct assignment..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#031E49]"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <NexButton
                  type="button"
                  variant="secondary"
                  onClick={() => setAssignModalOpen(false)}
                >
                  Cancel
                </NexButton>
                <NexButton type="submit" loading={busy} disabled={assignEnvs.length === 0}>
                  Assign Entitlement
                </NexButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT SERVICE CATALOGUE */}
      {editServiceTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#031E49]/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#031E49]">
                  Configure — {editServiceTarget.name}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {editServiceTarget.isImplemented
                    ? 'Backend implemented — may be AVAILABLE or temporarily paused.'
                    : 'Not implemented in backend — AVAILABLE is strictly blocked.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditServiceTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveService} className="mt-4 space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#031E49]">
                  Availability Status
                </label>
                <select
                  value={editSvcStatus}
                  onChange={(e) => setEditSvcStatus(e.target.value as ServiceAvailabilityStatus)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#031E49]"
                >
                  <option value="AVAILABLE" disabled={!editServiceTarget.isImplemented}>
                    AVAILABLE {!editServiceTarget.isImplemented ? '(Blocked: unimplemented)' : ''}
                  </option>
                  <option value="UNDER_DEVELOPMENT">UNDER DEVELOPMENT</option>
                  <option value="COMING_SOON">COMING SOON</option>
                  <option value="TEMPORARILY_UNAVAILABLE">TEMPORARILY UNAVAILABLE</option>
                  <option value="DISABLED">DISABLED</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#031E49]">
                  Default Rate Limit (req/min)
                </label>
                <input
                  type="number"
                  min={1}
                  max={10000}
                  value={editSvcRateLimit}
                  onChange={(e) => setEditSvcRateLimit(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#031E49]"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={editSvcRequiresKyb}
                  onChange={(e) => setEditSvcRequiresKyb(e.target.checked)}
                  className="accent-[#00B16A]"
                />
                Require KYB compliance verification before production approval
              </label>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <NexButton
                  type="button"
                  variant="secondary"
                  onClick={() => setEditServiceTarget(null)}
                >
                  Cancel
                </NexButton>
                <NexButton type="submit" loading={busy}>
                  Save Catalogue Entry
                </NexButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  )
}
