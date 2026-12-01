'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Ban, Eye, Loader2, PauseCircle, X } from 'lucide-react'
import { AdminShell } from '@/components/layout/admin-shell'
import {
  NexButton,
  NexCard,
  NexPagination,
  NexSearchInput,
  NexStatCard,
  NexTable,
} from '@/components/ui/design-system'
import { useAuth } from '@/context/auth-context'
import { useToast } from '@/context/toast-context'
import { ApiClientError, adminEntitlementsApi } from '@/lib/api'
import type { ApiEnvironment, ApiKeyEventItem, ApiKeyStatus, SafeApiKeyItem } from '@/lib/types'

function statusPill(status: string): string {
  switch (status) {
    case 'ACTIVE':
      return 'border-[#00B16A]/25 bg-[#00B16A]/10 text-[#008751]'
    case 'SUSPENDED':
      return 'border-orange-200 bg-orange-50 text-orange-800'
    case 'REVOKED':
    case 'EXPIRED':
      return 'border-red-200 bg-red-50 text-red-700'
    default:
      return 'border-slate-200 bg-slate-100 text-slate-600'
  }
}

export default function AdminApiKeysPage() {
  const { permissions } = useAuth()
  const { push: pushToast } = useToast()
  const showToast = useCallback(
    (opts: { type: 'success' | 'error' | 'info' | 'warning'; title: string; message: string }) => {
      pushToast(opts.type, opts.message, opts.title)
    },
    [pushToast]
  )
  const canManageKeys = permissions.includes('admin:api_keys:manage')

  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [apiKeys, setApiKeys] = useState<SafeApiKeyItem[]>([])
  const [search, setSearch] = useState('')
  const [envFilter, setEnvFilter] = useState<'' | ApiEnvironment>('')
  const [statusFilter, setStatusFilter] = useState<'' | ApiKeyStatus>('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  const [eventDrawer, setEventDrawer] = useState<{
    apiKey: SafeApiKeyItem
    events: ApiKeyEventItem[]
  } | null>(null)

  const [moderationModal, setModerationModal] = useState<{
    action: 'SUSPEND' | 'REVOKE'
    apiKey: SafeApiKeyItem
  } | null>(null)
  const [reason, setReason] = useState('')

  const loadKeys = useCallback(async () => {
    setLoading(true)
    try {
      const res = await adminEntitlementsApi.listAllApiKeys({
        search: search.trim() || undefined,
        environment: envFilter || undefined,
        status: statusFilter || undefined,
        page,
        limit: 20,
      })
      setApiKeys(res.apiKeys)
      setTotal(res.pagination.total)
      setTotalPages(res.pagination.totalPages)
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Load Failed',
        message: err instanceof ApiClientError ? err.message : 'Unable to fetch API keys.',
      })
    } finally {
      setLoading(false)
    }
  }, [search, envFilter, statusFilter, page, showToast])

  useEffect(() => {
    void loadKeys()
  }, [loadKeys])

  const openEvents = async (key: SafeApiKeyItem) => {
    setBusy(true)
    try {
      const data = await adminEntitlementsApi.getApiKeyEvents(key.id)
      setEventDrawer(data)
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Events Load Failed',
        message: err instanceof ApiClientError ? err.message : 'Could not fetch key events.',
      })
    } finally {
      setBusy(false)
    }
  }

  const handleConfirmModeration = async (e: FormEvent) => {
    e.preventDefault()
    if (!moderationModal) return
    setBusy(true)
    try {
      if (moderationModal.action === 'SUSPEND') {
        await adminEntitlementsApi.suspendApiKey(moderationModal.apiKey.id, reason.trim())
        showToast({
          type: 'warning',
          title: 'API Key Suspended',
          message: `${moderationModal.apiKey.name} suspended immediately across gateway routes.`,
        })
      } else {
        await adminEntitlementsApi.revokeApiKey(moderationModal.apiKey.id, reason.trim())
        showToast({
          type: 'warning',
          title: 'API Key Revoked',
          message: `${moderationModal.apiKey.name} permanently revoked.`,
        })
      }
      setModerationModal(null)
      setReason('')
      await loadKeys()
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Action Failed',
        message: err instanceof ApiClientError ? err.message : 'Could not moderate API key.',
      })
    } finally {
      setBusy(false)
    }
  }

  const activeCount = apiKeys.filter((k) => k.status === 'ACTIVE').length
  const liveCount = apiKeys.filter((k) => k.environment === 'LIVE').length
  const suspendedCount = apiKeys.filter((k) => k.status === 'SUSPENDED').length
  const revokedCount = apiKeys.filter((k) => k.status === 'REVOKED').length

  return (
    <AdminShell
      title="API Key Oversight"
      subtitle="Monitor organization API credentials across the platform with zero secret exposure and instant emergency suspension or revocation."
      requiredPermission="admin:api_keys:read"
    >
      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <NexStatCard
          label="Matching API Keys"
          value={total}
          subtext={`${activeCount} active on current page`}
          accent="navy"
        />
        <NexStatCard
          label="Live Production Keys"
          value={liveCount}
          subtext="Production environment credentials"
          accent="blue"
        />
        <NexStatCard
          label="Suspended Keys"
          value={suspendedCount}
          subtext="Temporarily paused"
          accent="amber"
        />
        <NexStatCard
          label="Revoked Keys"
          value={revokedCount}
          subtext="Permanently invalidated"
          accent="red"
        />
      </div>

      <NexCard
        title="Platform API Credentials Directory"
        subtitle="Plaintext secrets and cryptographic hashes are strictly excluded from administrative views."
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <NexSearchInput
            value={search}
            onChange={(v) => {
              setPage(1)
              setSearch(v)
            }}
            placeholder="Search by key name, ID, prefix, or organization..."
            className="w-full sm:w-80"
          />
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Filter environment"
              value={envFilter}
              onChange={(e) => {
                setPage(1)
                setEnvFilter(e.target.value as '' | ApiEnvironment)
              }}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#031E49]"
            >
              <option value="">All Environments</option>
              <option value="SANDBOX">SANDBOX</option>
              <option value="LIVE">LIVE</option>
            </select>
            <select
              aria-label="Filter status"
              value={statusFilter}
              onChange={(e) => {
                setPage(1)
                setStatusFilter(e.target.value as '' | ApiKeyStatus)
              }}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#031E49]"
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="SUSPENDED">SUSPENDED</option>
              <option value="REVOKED">REVOKED</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
            Loading API credentials...
          </div>
        ) : (
          <>
            <NexTable
              headers={[
                { label: 'Organization' },
                { label: 'Credential Metadata' },
                { label: 'Env' },
                { label: 'Scopes' },
                { label: 'Activity' },
                { label: 'Status' },
                { label: 'Controls', align: 'right' },
              ]}
              isEmpty={apiKeys.length === 0}
              emptyTitle="No API keys found"
              emptyDescription="Customer API keys created after entitlement approval will appear here."
            >
              {apiKeys.map((k) => (
                <tr key={k.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-[#031E49]">
                      {k.organization?.tradingName || k.organization?.legalName || k.organizationId}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {k.organization?.kind?.replace(/_/g, ' ') ?? 'Organization'}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-[#031E49]">{k.name}</div>
                    <div className="font-mono text-[10px] text-slate-500">
                      {k.keyId} · {k.maskedKey}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                        k.environment === 'LIVE'
                          ? 'border-[#0B5ED7]/25 bg-[#0B5ED7]/10 text-[#0B5ED7]'
                          : 'border-slate-200 bg-slate-100 text-slate-700'
                      }`}
                    >
                      {k.environment}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {k.scopes.map((s) => (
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
                    <div className="font-semibold text-[#031E49]">{k.usageCount} calls</div>
                    <div className="text-[10px] text-slate-400">
                      {k.lastUsedAt
                        ? `${new Date(k.lastUsedAt).toLocaleDateString()} (${k.lastUsedIp ?? 'IP n/a'})`
                        : 'Unused'}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusPill(
                        k.status
                      )}`}
                    >
                      {k.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <NexButton size="sm" variant="ghost" icon={Eye} onClick={() => void openEvents(k)}>
                        Events
                      </NexButton>
                      {canManageKeys && k.status === 'ACTIVE' && (
                        <NexButton
                          size="sm"
                          variant="secondary"
                          icon={PauseCircle}
                          disabled={busy}
                          onClick={() => {
                            setReason('')
                            setModerationModal({ action: 'SUSPEND', apiKey: k })
                          }}
                        >
                          Suspend
                        </NexButton>
                      )}
                      {canManageKeys && k.status !== 'REVOKED' && (
                        <NexButton
                          size="sm"
                          variant="danger"
                          icon={Ban}
                          disabled={busy}
                          onClick={() => {
                            setReason('')
                            setModerationModal({ action: 'REVOKE', apiKey: k })
                          }}
                        >
                          Revoke
                        </NexButton>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </NexTable>
            {totalPages > 1 && (
              <div className="mt-4">
                <NexPagination page={page} totalPages={totalPages} onPageChange={setPage} />
              </div>
            )}
          </>
        )}
      </NexCard>

      {/* MODAL: API KEY EVENTS */}
      {eventDrawer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#031E49]/50 p-4 backdrop-blur-xs">
          <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#031E49]">
                  Security Events — {eventDrawer.apiKey.name}
                </h3>
                <p className="font-mono text-[11px] text-slate-500">
                  {eventDrawer.apiKey.keyId} · {eventDrawer.apiKey.maskedKey}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEventDrawer(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 divide-y divide-slate-100">
              {eventDrawer.events.map((ev) => (
                <div key={ev.id} className="flex items-start justify-between gap-2 py-2.5 text-xs">
                  <div>
                    <div className="font-semibold text-[#031E49]">{ev.eventType}</div>
                    {ev.reason && <div className="text-[11px] text-slate-600">{ev.reason}</div>}
                    <div className="text-[10px] text-slate-400">
                      {ev.actorEmail ? `${ev.actorEmail} (${ev.actorRole})` : 'System'} · IP:{' '}
                      {ev.ipAddress ?? 'n/a'}
                    </div>
                  </div>
                  <span className="shrink-0 text-[10px] text-slate-400">
                    {new Date(ev.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADMIN SUSPEND / REVOKE API KEY */}
      {moderationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#031E49]/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-[#031E49]">
                {moderationModal.action === 'SUSPEND' ? 'Suspend' : 'Permanently Revoke'} API Key
              </h3>
              <button
                type="button"
                onClick={() => setModerationModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-600">
              Target: <strong>{moderationModal.apiKey.name}</strong> (
              <span className="font-mono">{moderationModal.apiKey.keyId}</span>). Takes effect
              immediately on all NexCheck API gateway endpoints.
            </p>
            <form onSubmit={handleConfirmModeration} className="mt-3 space-y-3">
              <textarea
                required
                minLength={5}
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Enter mandatory security or compliance reason (min 5 chars)..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#031E49]"
              />
              <div className="flex justify-end gap-2">
                <NexButton
                  type="button"
                  variant="secondary"
                  onClick={() => setModerationModal(null)}
                >
                  Cancel
                </NexButton>
                <NexButton
                  type="submit"
                  variant="danger"
                  loading={busy}
                  disabled={reason.trim().length < 5}
                >
                  Confirm {moderationModal.action === 'SUSPEND' ? 'Suspension' : 'Revocation'}
                </NexButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  )
}
