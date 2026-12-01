'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Loader2, Plus } from 'lucide-react'
import { AdminShell } from '@/components/layout/admin-shell'
import { NexButton, NexCard } from '@/components/ui/design-system'
import { useAuth } from '@/context/auth-context'
import { useToast } from '@/context/toast-context'
import { ApiClientError, adminApi } from '@/lib/api'
import type { PlatformIncidentItem } from '@/lib/types'

export default function AdminIncidentsPage() {
  const { permissions } = useAuth()
  const toast = useToast()

  const [incidents, setIncidents] = useState<PlatformIncidentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const [title, setTitle] = useState('')
  const [service, setService] = useState('Identity Verification')
  const [severity, setSeverity] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'>('MEDIUM')
  const [summary, setSummary] = useState('')

  const canManage = permissions.includes('admin:incidents:manage')

  const loadIncidents = useCallback(async () => {
    setLoading(true)
    try {
      const list = await adminApi.listIncidents()
      setIncidents(list)
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Unable to load platform incidents.'
      )
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    void loadIncidents()
  }, [loadIncidents])

  async function handleCreateIncident(e: FormEvent) {
    e.preventDefault()
    if (!canManage || busy) return
    setBusy(true)
    try {
      await adminApi.createIncident({
        title: title.trim(),
        service: service.trim(),
        severity,
        summary: summary.trim(),
      })
      setTitle('')
      setSummary('')
      await loadIncidents()
      toast.success('Operational incident logged and persisted.')
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Unable to report incident.')
    } finally {
      setBusy(false)
    }
  }

  async function handleStatusUpdate(
    incident: PlatformIncidentItem,
    nextStatus: PlatformIncidentItem['status']
  ) {
    if (!canManage || busy) return
    setBusy(true)
    try {
      await adminApi.updateIncident(incident.id, { status: nextStatus })
      await loadIncidents()
      toast.success(`Incident "${incident.title}" updated to ${nextStatus}.`)
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Unable to update incident status.'
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <AdminShell
      title="Incident Command"
      subtitle="Track, triage, and resolve platform operational incidents with immutable audit logging."
      requiredPermission="admin:incidents:read"
    >
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <NexCard title={`Recorded Incidents (${incidents.length})`} noPadding>
            {loading ? (
              <div className="flex items-center gap-2 p-6 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
                Loading incidents...
              </div>
            ) : incidents.length === 0 ? (
              <div className="p-6 text-xs text-slate-500">
                No operational incidents have been reported.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {incidents.map((inc) => (
                  <div key={inc.id} className="space-y-2 p-4 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-[#031E49]">{inc.title}</div>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          Service: {inc.service} · Severity:{' '}
                          <span className="font-semibold text-[#031E49]">{inc.severity}</span> ·
                          Status: <span className="font-semibold text-[#0B5ED7]">{inc.status}</span>
                        </div>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {new Date(inc.createdAt).toLocaleString()}
                      </div>
                    </div>

                    <p className="text-slate-600">{inc.summary}</p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-slate-500">
                        {inc.reportedBy
                          ? `Reported by ${inc.reportedBy.fullName} (${inc.reportedBy.email})`
                          : 'Reported by System'}
                        {inc.resolvedAt
                          ? ` · Resolved ${new Date(inc.resolvedAt).toLocaleString()}`
                          : ''}
                      </span>

                      {canManage && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(['INVESTIGATING', 'IDENTIFIED', 'MONITORING', 'RESOLVED'] as const).map(
                            (st) => (
                              <NexButton
                                key={st}
                                type="button"
                                size="sm"
                                variant={inc.status === st ? 'primary' : 'secondary'}
                                disabled={busy || inc.status === st}
                                onClick={() => void handleStatusUpdate(inc, st)}
                              >
                                {st}
                              </NexButton>
                            )
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </NexCard>
        </div>

        <div className="lg:col-span-4">
          <NexCard
            title="Report Operational Incident"
            subtitle="Log a live service issue for operations tracking."
          >
            {!canManage ? (
              <p className="text-xs text-slate-500">
                Your administrator role has read-only incident visibility. Creating or updating
                incidents requires <code>admin:incidents:manage</code>.
              </p>
            ) : (
              <form onSubmit={handleCreateIncident} className="space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-semibold text-[#031E49]">Incident Title</label>
                  <input
                    required
                    minLength={4}
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Elevated latency on Bank Name Enquiry"
                    className="nex-input px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#031E49]">
                    Affected Service
                  </label>
                  <input
                    required
                    type="text"
                    value={service}
                    onChange={(e) => setService(e.target.value)}
                    placeholder="e.g. Bank Name Enquiry"
                    className="nex-input px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#031E49]">Severity</label>
                  <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value as typeof severity)}
                    className="nex-input px-3 py-2"
                  >
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="CRITICAL">CRITICAL</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#031E49]">
                    Summary & Impact
                  </label>
                  <textarea
                    required
                    minLength={8}
                    rows={3}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="Describe affected regions, symptoms, and initial mitigation..."
                    className="nex-input px-3 py-2"
                  />
                </div>
                <NexButton
                  type="submit"
                  variant="primary"
                  icon={Plus}
                  loading={busy}
                  className="w-full"
                >
                  Create Incident
                </NexButton>
              </form>
            )}
          </NexCard>
        </div>
      </div>
    </AdminShell>
  )
}
