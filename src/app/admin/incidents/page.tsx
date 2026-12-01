'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { AlertCircle, CheckCircle2, Loader2, Plus } from 'lucide-react'
import { AdminShell } from '@/components/layout/admin-shell'
import { useAuth } from '@/context/auth-context'
import { ApiClientError, adminApi } from '@/lib/api'
import type { PlatformIncidentItem } from '@/lib/types'

export default function AdminIncidentsPage() {
  const { permissions } = useAuth()
  const [incidents, setIncidents] = useState<PlatformIncidentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [title, setTitle] = useState('')
  const [service, setService] = useState('Identity Verification')
  const [severity, setSeverity] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'>('MEDIUM')
  const [summary, setSummary] = useState('')

  const canManage = permissions.includes('admin:incidents:manage')

  const loadIncidents = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const list = await adminApi.listIncidents()
      setIncidents(list)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load platform incidents.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadIncidents()
  }, [loadIncidents])

  async function handleCreateIncident(e: FormEvent) {
    e.preventDefault()
    if (!canManage || busy) return
    setBusy(true)
    setError(null)
    setNotice(null)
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
      setNotice('Operational incident logged and persisted.')
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to report incident.')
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
    setError(null)
    setNotice(null)
    try {
      await adminApi.updateIncident(incident.id, { status: nextStatus })
      await loadIncidents()
      setNotice(`Incident "${incident.title}" updated to ${nextStatus}.`)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to update incident status.')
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
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="flex items-start gap-2 rounded-lg border border-[#00B16A]/30 bg-[#00B16A]/10 px-3 py-2 text-xs font-medium text-[#031E49]">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00B16A]" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-8">
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-100 px-4 py-3">
              <h2 className="text-sm font-bold text-[#031E49]">
                Recorded Incidents ({incidents.length})
              </h2>
            </div>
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
                              <button
                                key={st}
                                type="button"
                                disabled={busy || inc.status === st}
                                onClick={() => void handleStatusUpdate(inc, st)}
                                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                                  inc.status === st
                                    ? 'bg-[#031E49] text-white'
                                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-[#F8FAFC]'
                                }`}
                              >
                                {st}
                              </button>
                            )
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
              <Plus className="h-4 w-4 text-[#00B16A]" />
              <h2 className="text-sm font-bold text-[#031E49]">Report Operational Incident</h2>
            </div>

            {!canManage ? (
              <p className="mt-3 text-xs text-slate-500">
                Your administrator role has read-only incident visibility. Creating or updating
                incidents requires <code>admin:incidents:manage</code>.
              </p>
            ) : (
              <form onSubmit={handleCreateIncident} className="mt-3 space-y-3 text-xs">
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
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-lg bg-[#031E49] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#061224] disabled:opacity-50"
                >
                  {busy ? 'Logging Incident...' : 'Create Incident'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  )
}
