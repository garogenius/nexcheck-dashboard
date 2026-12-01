'use client'

import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react'
import { MetricCard, TrendBarChart } from '@/components/dashboard/dashboard-charts'
import { AdminShell } from '@/components/layout/admin-shell'
import { ApiClientError, adminApi } from '@/lib/api'
import type { AdminMonitoringData, DateRangeKey } from '@/lib/types'

function formatUptime(seconds: number): string {
  const hrs = Math.floor(seconds / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m ${seconds % 60}s`
}

export default function AdminMonitoringPage() {
  const [range, setRange] = useState<DateRangeKey>('30d')
  const [data, setData] = useState<AdminMonitoringData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadMonitoring = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await adminApi.getMonitoring(range)
      setData(res)
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to load platform monitoring data.'
      )
    } finally {
      setLoading(false)
    }
  }, [range])

  useEffect(() => {
    void loadMonitoring()
  }, [loadMonitoring])

  return (
    <AdminShell
      title="Platform Monitoring"
      subtitle="Live infrastructure health, PostgreSQL latency, API throughput, error rates, and service-level performance."
      requiredPermission="admin:monitoring:read"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex items-center gap-1.5">
          {(['7d', '30d', '90d'] as DateRangeKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setRange(key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                range === key
                  ? 'bg-[#031E49] text-white'
                  : 'border border-slate-200 bg-[#F8FAFC] text-slate-600 hover:text-[#031E49]'
              }`}
            >
              Last {key}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void loadMonitoring()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#031E49] hover:bg-[#F8FAFC]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Telemetry
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading && !data ? (
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-6 text-xs text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
          Collecting live platform telemetry...
        </div>
      ) : data ? (
        <div className="space-y-4">
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              label="API Service Health"
              value={data.health.apiServiceStatus}
              subtext={`Availability: ${data.health.availabilityPercent}%`}
              accent="emerald"
            />
            <MetricCard
              label="Database Health"
              value={data.health.databaseStatus}
              subtext={`Latency: ${data.health.databaseLatencyMs} ms`}
              accent="blue"
            />
            <MetricCard
              label="Server Uptime"
              value={formatUptime(data.health.serverUptimeSeconds)}
              subtext={`Memory RSS: ${data.health.memoryRssMb} MB`}
              accent="navy"
            />
            <MetricCard
              label="Open Incidents"
              value={data.metrics.openIncidents}
              subtext="Unresolved operational alerts"
              accent={data.metrics.openIncidents > 0 ? 'red' : 'emerald'}
            />
          </section>

          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              label={`API Requests (${range})`}
              value={data.metrics.totalRequests.toLocaleString()}
              subtext="Across all tenants"
              accent="navy"
            />
            <MetricCard
              label="Failed Requests"
              value={data.metrics.failedRequests.toLocaleString()}
              subtext={`Error rate: ${data.metrics.errorRatePercent}%`}
              accent={data.metrics.errorRatePercent > 5 ? 'red' : 'amber'}
            />
            <MetricCard
              label="Avg Response Time"
              value={`${data.metrics.avgLatencyMs} ms`}
              subtext="Mean API latency"
              accent="blue"
            />
            <MetricCard
              label="Tracked Services"
              value={data.serviceBreakdown.length}
              subtext="Active telemetry modules"
              accent="emerald"
            />
          </section>

          <TrendBarChart
            title="Daily API Traffic & Error Trend"
            subtitle={`Successful versus failed requests across the NexCheck platform (${range}).`}
            data={data.dailySeries}
          />

          <section className="grid gap-4 lg:grid-cols-2">
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-100 px-4 py-3">
                <h2 className="text-sm font-bold text-[#031E49]">Service Latency & Error Breakdown</h2>
              </div>
              {data.serviceBreakdown.length === 0 ? (
                <div className="p-4 text-xs text-slate-500">No service requests logged yet.</div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] text-slate-500">
                    <tr>
                      <th className="px-4 py-2 font-semibold">Service</th>
                      <th className="px-4 py-2 font-semibold">Requests</th>
                      <th className="px-4 py-2 font-semibold">Error Rate</th>
                      <th className="px-4 py-2 font-semibold">Avg Latency</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.serviceBreakdown.map((svc) => (
                      <tr key={svc.service}>
                        <td className="px-4 py-2.5 font-semibold text-[#031E49]">{svc.service}</td>
                        <td className="px-4 py-2.5 text-slate-600">{svc.requests}</td>
                        <td className="px-4 py-2.5 text-slate-600">{svc.errorRatePercent}%</td>
                        <td className="px-4 py-2.5 text-slate-600">{svc.avgLatencyMs} ms</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h2 className="text-sm font-bold text-[#031E49]">Recent System Security Events</h2>
              <div className="mt-3 max-h-64 divide-y divide-slate-100 overflow-y-auto text-xs">
                {data.recentSystemActivities.length === 0 ? (
                  <p className="py-3 text-slate-500">No system security events recorded.</p>
                ) : (
                  data.recentSystemActivities.map((ev) => (
                    <div key={ev.id} className="flex items-start justify-between gap-2 py-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-[#031E49]">{ev.action}</div>
                        <div className="truncate text-[11px] text-slate-500">
                          {ev.email || 'System'} · {ev.severity} · {ev.outcome}
                        </div>
                      </div>
                      <span className="shrink-0 text-[11px] text-slate-400">
                        {new Date(ev.createdAt).toLocaleString()}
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
