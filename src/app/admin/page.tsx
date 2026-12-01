'use client'

import { useEffect, useState } from 'react'
import { AlertCircle, Loader2 } from 'lucide-react'
import { AdminShell } from '@/components/layout/admin-shell'
import { ApiClientError, adminApi } from '@/lib/api'
import type { AdminOverviewData } from '@/lib/types'

export default function AdminOverviewPage() {
  const [data, setData] = useState<AdminOverviewData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    adminApi
      .getOverview()
      .then((res) => {
        if (!cancelled) setData(res)
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiClientError ? err.message : 'Unable to load administration overview.')
        }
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
      title="Administration Overview"
      subtitle="Live platform metrics, organization review queue, and recent activity directly from the NexCheck database."
      requiredPermission="admin:dashboard:read"
    >
      {loading ? (
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-6 text-xs text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
          Loading live metrics...
        </div>
      ) : error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : data ? (
        <div className="space-y-5">
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Total Registered Users', value: data.metrics.totalUsers },
              { label: 'Individual Accounts', value: data.metrics.individualAccounts },
              { label: 'Business Accounts', value: data.metrics.businessAccounts },
              { label: 'Banking / Enterprise', value: data.metrics.enterpriseAccounts },
              { label: 'Total Organizations', value: data.metrics.totalOrganizations },
              { label: 'Pending Org Reviews', value: data.metrics.pendingOrganizationReviews },
              { label: 'Active Accounts', value: data.metrics.activeAccounts },
              { label: 'Suspended Accounts', value: data.metrics.suspendedAccounts },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
              >
                <div className="text-[11px] font-medium text-slate-500">{item.label}</div>
                <div className="mt-1 text-2xl font-bold tracking-tight text-[#031E49]">
                  {item.value}
                </div>
              </div>
            ))}
          </section>

          <section className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h2 className="text-sm font-bold text-[#031E49]">Recent Platform Activities</h2>
              <div className="mt-3 divide-y divide-slate-100 text-xs">
                {data.recentPlatformActivities.length === 0 ? (
                  <p className="py-3 text-slate-500">No platform activities recorded yet.</p>
                ) : (
                  data.recentPlatformActivities.map((act) => (
                    <div key={act.id} className="flex items-start justify-between gap-2 py-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-[#031E49]">{act.action}</div>
                        <div className="truncate text-[11px] text-slate-500">
                          {act.email || 'System'} · {act.outcome}
                          {act.reason ? ` — ${act.reason}` : ''}
                        </div>
                      </div>
                      <span className="shrink-0 text-[11px] text-slate-400">
                        {new Date(act.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h2 className="text-sm font-bold text-[#031E49]">Recent Administrative Actions</h2>
              <div className="mt-3 divide-y divide-slate-100 text-xs">
                {data.recentAdminActions.length === 0 ? (
                  <p className="py-3 text-slate-500">No administrative actions recorded yet.</p>
                ) : (
                  data.recentAdminActions.map((act) => (
                    <div key={act.id} className="flex items-start justify-between gap-2 py-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-[#031E49]">{act.summary}</div>
                        <div className="text-[11px] text-slate-500">
                          {act.actorEmail} ({act.actorRole}) · {act.action}
                        </div>
                      </div>
                      <span className="shrink-0 text-[11px] text-slate-400">
                        {new Date(act.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </div>
      ) : null}
    </AdminShell>
  )
}
