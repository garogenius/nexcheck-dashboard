'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { AlertCircle, ArrowRight, Loader2 } from 'lucide-react'
import { MetricCard } from '@/components/dashboard/dashboard-charts'
import { AdminShell } from '@/components/layout/admin-shell'
import { ApiClientError, adminApi } from '@/lib/api'
import type { AdminOverviewData } from '@/lib/types'

function formatUptime(seconds?: number): string {
  if (!seconds && seconds !== 0) return '—'
  const hrs = Math.floor(seconds / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m ${seconds % 60}s`
}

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
          setError(
            err instanceof ApiClientError ? err.message : 'Unable to load administration overview.'
          )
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
      title="Platform Overview"
      subtitle="Live platform metrics, API traffic, organization review queue, incidents, and operational telemetry."
      requiredPermission="admin:dashboard:read"
    >
      {loading ? (
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-6 text-xs text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
          Loading live platform metrics...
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
            <MetricCard
              label="Total Registered Users"
              value={data.metrics.totalUsers}
              subtext={`${data.metrics.activeAccounts} active · ${data.metrics.suspendedAccounts} suspended`}
              accent="navy"
            />
            <MetricCard
              label="Account Distribution"
              value={`${data.metrics.individualAccounts} / ${data.metrics.businessAccounts} / ${data.metrics.enterpriseAccounts}`}
              subtext="Individual / Business / Enterprise"
              accent="blue"
            />
            <MetricCard
              label="Organizations"
              value={data.metrics.totalOrganizations}
              subtext={`${data.metrics.pendingOrganizationReviews} pending review · ${data.metrics.approvedOrganizations} approved`}
              accent={data.metrics.pendingOrganizationReviews > 0 ? 'amber' : 'emerald'}
            />
            <MetricCard
              label="Platform API Requests"
              value={(data.metrics.totalApiRequests ?? 0).toLocaleString()}
              subtext={`${(data.metrics.totalVerifications ?? 0).toLocaleString()} verifications recorded`}
              accent="emerald"
            />
          </section>

          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              label="Open Incidents"
              value={data.metrics.openIncidents ?? 0}
              subtext="Active operational incidents"
              accent={(data.metrics.openIncidents ?? 0) > 0 ? 'red' : 'emerald'}
            />
            <MetricCard
              label="Database Latency"
              value={
                data.metrics.databaseLatencyMs !== undefined
                  ? `${data.metrics.databaseLatencyMs} ms`
                  : '—'
              }
              subtext="Live PostgreSQL ping"
              accent="blue"
            />
            <MetricCard
              label="API Server Uptime"
              value={formatUptime(data.metrics.serverUptimeSeconds)}
              subtext="Current process uptime"
              accent="navy"
            />
            <MetricCard
              label="Internal Administrators"
              value={data.metrics.internalAdminAccounts}
              subtext="MFA-protected staff accounts"
              accent="navy"
            />
          </section>

          <section className="grid gap-3 sm:grid-cols-3">
            <Link
              href="/admin/organizations?filter=PENDING_REVIEW"
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3.5 text-xs font-semibold text-[#031E49] transition hover:border-[#0B5ED7]"
            >
              <span>
                Verification Review Queue ({data.metrics.pendingOrganizationReviews})
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[#0B5ED7]" />
            </Link>
            <Link
              href="/admin/monitoring"
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3.5 text-xs font-semibold text-[#031E49] transition hover:border-[#0B5ED7]"
            >
              <span>Open Platform Monitoring</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#0B5ED7]" />
            </Link>
            <Link
              href="/admin/incidents"
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3.5 text-xs font-semibold text-[#031E49] transition hover:border-[#0B5ED7]"
            >
              <span>Incident Command ({data.metrics.openIncidents ?? 0} open)</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#0B5ED7]" />
            </Link>
          </section>

          {data.recentIncidents && data.recentIncidents.length > 0 && (
            <section className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#031E49]">Recent Operational Incidents</h2>
                <Link
                  href="/admin/incidents"
                  className="text-xs font-semibold text-[#0B5ED7] hover:underline"
                >
                  Manage All
                </Link>
              </div>
              <div className="mt-3 divide-y divide-slate-100 text-xs">
                {data.recentIncidents.map((inc) => (
                  <div key={inc.id} className="flex flex-wrap items-start justify-between gap-2 py-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-[#031E49]">{inc.title}</div>
                      <div className="text-[11px] text-slate-500">
                        {inc.service} · Severity: {inc.severity} · Status: {inc.status}
                      </div>
                    </div>
                    <span className="shrink-0 text-[11px] text-slate-400">
                      {new Date(inc.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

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
