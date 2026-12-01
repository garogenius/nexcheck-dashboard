'use client'

import type { ReactNode } from 'react'

export function MetricCard({
  label,
  value,
  subtext,
  accent,
}: {
  label: string
  value: string | number
  subtext?: string
  accent?: 'navy' | 'emerald' | 'blue' | 'amber' | 'red'
}) {
  const accentColor =
    accent === 'emerald'
      ? 'text-[#00B16A]'
      : accent === 'blue'
        ? 'text-[#0B5ED7]'
        : accent === 'amber'
          ? 'text-amber-600'
          : accent === 'red'
            ? 'text-red-600'
            : 'text-[#031E49]'

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
      <div className="text-[11px] font-medium text-slate-500">{label}</div>
      <div className={`mt-1 text-xl font-bold tracking-tight ${accentColor}`}>{value}</div>
      {subtext && <div className="mt-0.5 text-[11px] text-slate-500">{subtext}</div>}
    </div>
  )
}

export function TrendBarChart({
  title,
  subtitle,
  data,
}: {
  title: string
  subtitle?: string
  data: Array<{ date: string; total: number; success: number; failed: number; pending?: number }>
}) {
  const maxVal = Math.max(1, ...data.map((d) => d.total))

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#031E49]">{title}</h3>
          {subtitle && <p className="text-[11px] text-slate-500">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-3 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-xs bg-[#00B16A]" /> Success
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-xs bg-red-500" /> Failed
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-xs bg-[#0B5ED7]" /> Pending
          </span>
        </div>
      </div>

      {data.length === 0 || data.every((d) => d.total === 0) ? (
        <div className="flex h-36 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-[#F8FAFC] text-xs text-slate-500">
          No recorded activity within this date range yet.
        </div>
      ) : (
        <div className="flex h-40 items-end gap-1.5 pt-2">
          {data.map((d) => {
            const totalHeight = Math.max(6, Math.round((d.total / maxVal) * 100))
            const successPct = d.total > 0 ? Math.round((d.success / d.total) * 100) : 0
            const failedPct = d.total > 0 ? Math.round((d.failed / d.total) * 100) : 0
            const pendingPct = Math.max(0, 100 - successPct - failedPct)

            return (
              <div
                key={d.date}
                title={`${d.date}: ${d.total} total (${d.success} success, ${d.failed} failed)`}
                className="group flex h-full flex-1 flex-col items-center justify-end gap-1"
              >
                <div className="text-[10px] font-semibold text-slate-500 opacity-0 transition group-hover:opacity-100">
                  {d.total}
                </div>
                <div
                  className="flex w-full max-w-[26px] flex-col-reverse overflow-hidden rounded-t-sm bg-slate-100 transition-all"
                  style={{ height: `${totalHeight}%` }}
                >
                  {successPct > 0 && (
                    <div className="w-full bg-[#00B16A]" style={{ height: `${successPct}%` }} />
                  )}
                  {pendingPct > 0 && (
                    <div className="w-full bg-[#0B5ED7]" style={{ height: `${pendingPct}%` }} />
                  )}
                  {failedPct > 0 && (
                    <div className="w-full bg-red-500" style={{ height: `${failedPct}%` }} />
                  )}
                </div>
                <span className="text-[10px] text-slate-400">{d.date.slice(5)}</span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function HorizontalBreakdownChart({
  title,
  items,
}: {
  title: string
  items: Array<{ label: string; count: number; detail?: string; color?: string }>
}) {
  const max = Math.max(1, ...items.map((i) => i.count))
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <h3 className="text-sm font-bold text-[#031E49]">{title}</h3>
      {items.length === 0 ? (
        <p className="mt-3 text-xs text-slate-500">No service telemetry recorded yet.</p>
      ) : (
        <div className="mt-3 space-y-2.5">
          {items.map((item) => (
            <div key={item.label} className="space-y-1 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#031E49]">{item.label}</span>
                <span className="text-[11px] text-slate-500">
                  {item.count} {item.detail ? `· ${item.detail}` : ''}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${Math.max(4, Math.round((item.count / max) * 100))}%`,
                    backgroundColor: item.color ?? '#031E49',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function LoadingSkeleton({ cards = 4 }: { cards?: number }) {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: cards }).map((_, i) => (
          <div key={i} className="h-20 animate-pulse rounded-xl border border-slate-200 bg-white p-4">
            <div className="h-2.5 w-24 rounded bg-slate-200" />
            <div className="mt-3 h-6 w-16 rounded bg-slate-200" />
          </div>
        ))}
      </div>
      <div className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white" />
    </div>
  )
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center">
      <h3 className="text-sm font-bold text-[#031E49]">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">{description}</p>
      {action && <div className="mt-3 flex justify-center">{action}</div>}
    </div>
  )
}
