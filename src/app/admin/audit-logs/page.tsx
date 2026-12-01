'use client'

import { useEffect, useState } from 'react'
import { AlertCircle, Loader2 } from 'lucide-react'
import { AdminShell } from '@/components/layout/admin-shell'
import { ApiClientError, adminApi } from '@/lib/api'
import type { AdminAuditLogsData } from '@/lib/types'

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AdminAuditLogsData | null>(null)
  const [tab, setTab] = useState<'admin' | 'security'>('admin')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    adminApi
      .getAuditLogs(60)
      .then((res) => {
        if (!cancelled) setLogs(res)
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiClientError ? err.message : 'Unable to load audit logs.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <AdminShell
      title="Administrative & Security Audit Logs"
      subtitle="Immutable trail of administrative operations, tenant access violations, and authentication events."
      requiredPermission="admin:audit:read"
    >
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab('admin')}
          className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
            tab === 'admin' ? 'bg-[#031E49] text-white' : 'border border-slate-200 bg-white text-slate-600'
          }`}
        >
          Administrative Actions ({logs?.adminLogs.length ?? 0})
        </button>
        <button
          type="button"
          onClick={() => setTab('security')}
          className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
            tab === 'security' ? 'bg-[#031E49] text-white' : 'border border-slate-200 bg-white text-slate-600'
          }`}
        >
          Platform Security Events ({logs?.securityLogs.length ?? 0})
        </button>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-6 text-xs text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
          Loading audit logs...
        </div>
      ) : error ? (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : logs ? (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          {tab === 'admin' ? (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Timestamp</th>
                  <th className="px-4 py-2.5 font-semibold">Actor</th>
                  <th className="px-4 py-2.5 font-semibold">Action</th>
                  <th className="px-4 py-2.5 font-semibold">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.adminLogs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-4 text-slate-500">
                      No administrative audit logs recorded yet.
                    </td>
                  </tr>
                ) : (
                  logs.adminLogs.map((l) => (
                    <tr key={l.id}>
                      <td className="whitespace-nowrap px-4 py-2.5 text-slate-500">
                        {new Date(l.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="font-semibold text-[#031E49]">{l.actorEmail}</div>
                        <div className="text-[11px] text-slate-500">{l.actorRole}</div>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-[#031E49]">
                        {l.action}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">{l.summary}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Timestamp</th>
                  <th className="px-4 py-2.5 font-semibold">Event</th>
                  <th className="px-4 py-2.5 font-semibold">Severity / Outcome</th>
                  <th className="px-4 py-2.5 font-semibold">Account / Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.securityLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="whitespace-nowrap px-4 py-2.5 text-slate-500">
                      {new Date(l.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-[#031E49]">{l.action}</td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {l.severity} · {l.outcome}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {l.email || 'Anonymous'}
                      {l.reason ? ` — ${l.reason}` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : null}
    </AdminShell>
  )
}
