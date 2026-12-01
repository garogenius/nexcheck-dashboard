'use client'

import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Loader2, Search, X, type LucideIcon } from 'lucide-react'

// --- 1. Global Primary & Secondary Action Buttons ---

export type NexButtonVariant = 'primary' | 'secondary' | 'emerald' | 'danger' | 'ghost'
export type NexButtonSize = 'sm' | 'md'

export interface NexButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: NexButtonVariant
  size?: NexButtonSize
  loading?: boolean
  icon?: LucideIcon
}

export function NexButton({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon: Icon,
  disabled,
  className = '',
  children,
  ...rest
}: NexButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/25 disabled:cursor-not-allowed disabled:opacity-55'

  const variantStyles: Record<NexButtonVariant, string> = {
    primary: 'bg-[#031E49] text-white hover:bg-[#061224] shadow-2xs',
    emerald: 'bg-[#00B16A] text-white hover:bg-[#00995b] shadow-2xs',
    secondary:
      'border border-slate-300 bg-white text-[#031E49] hover:border-slate-400 hover:bg-[#F8FAFC]',
    danger: 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100',
    ghost: 'text-slate-600 hover:bg-slate-100 hover:text-[#031E49]',
  }

  const sizeStyles: Record<NexButtonSize, string> = {
    sm: 'px-2.5 py-1.5 text-[11px]',
    md: 'px-3.5 py-2 text-xs',
  }

  return (
    <button
      disabled={disabled || loading}
      className={`${base} ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      {...rest}
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
      ) : Icon ? (
        <Icon className="h-3.5 w-3.5 shrink-0" />
      ) : null}
      {children}
    </button>
  )
}

// --- 2. Global UI Design Card ---

export interface NexCardProps {
  title?: string
  subtitle?: string
  action?: ReactNode
  noPadding?: boolean
  className?: string
  children: ReactNode
}

export function NexCard({
  title,
  subtitle,
  action,
  noPadding = false,
  className = '',
  children,
}: NexCardProps) {
  return (
    <section
      className={`rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_10px_-3px_rgba(3,30,73,0.06)] ${className}`}
    >
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
          <div className="min-w-0">
            {title && <h2 className="text-sm font-bold text-[#031E49]">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-[11px] text-slate-500">{subtitle}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className={noPadding ? '' : 'p-5'}>{children}</div>
    </section>
  )
}

// --- 3. Global Stats Card (Executive Reference Design — No Stat Icons) ---

export type NexStatAccent = 'navy' | 'emerald' | 'blue' | 'amber' | 'red'

export interface NexStatCardProps {
  label: string
  value: string | number
  subtext?: string
  accent?: NexStatAccent
}

const SPARKLINE_CONFIG: Record<
  NexStatAccent,
  { stroke: string; subtextClass: string; points: string; area: string }
> = {
  navy: {
    stroke: '#031E49',
    subtextClass: 'text-[#00B16A]',
    points: 'M2 34 L18 28 L30 30 L44 19 L56 24 L72 13 L86 15 L100 6',
    area: 'M2 34 L18 28 L30 30 L44 19 L56 24 L72 13 L86 15 L100 6 L100 38 L2 38 Z',
  },
  emerald: {
    stroke: '#00B16A',
    subtextClass: 'text-[#00B16A]',
    points: 'M2 33 L16 25 L28 28 L42 18 L56 23 L70 14 L84 10 L100 7',
    area: 'M2 33 L16 25 L28 28 L42 18 L56 23 L70 14 L84 10 L100 7 L100 38 L2 38 Z',
  },
  blue: {
    stroke: '#0B5ED7',
    subtextClass: 'text-[#0B5ED7]',
    points: 'M2 34 L18 27 L32 29 L46 21 L60 22 L76 14 L88 16 L100 9',
    area: 'M2 34 L18 27 L32 29 L46 21 L60 22 L76 14 L88 16 L100 9 L100 38 L2 38 Z',
  },
  amber: {
    stroke: '#E0911F',
    subtextClass: 'text-amber-600',
    points: 'M2 34 L18 29 L30 24 L44 27 L58 17 L72 22 L86 12 L100 9',
    area: 'M2 34 L18 29 L30 24 L44 27 L58 17 L72 22 L86 12 L100 9 L100 38 L2 38 Z',
  },
  red: {
    stroke: '#DC2626',
    subtextClass: 'text-red-600',
    points: 'M2 31 L18 26 L32 29 L46 20 L60 24 L74 15 L88 19 L100 12',
    area: 'M2 31 L18 26 L32 29 L46 20 L60 24 L74 15 L88 19 L100 12 L100 38 L2 38 Z',
  },
}

export function NexStatCard({
  label,
  value,
  subtext,
  accent = 'navy',
}: NexStatCardProps) {
  const spark = SPARKLINE_CONFIG[accent]
  const gradId = `nex-spark-${accent}-${label.replace(/[^a-zA-Z0-9]/g, '').toLowerCase()}`

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white px-4 py-4 shadow-[0_2px_10px_-3px_rgba(3,30,73,0.06)] transition hover:border-slate-300/90">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="truncate text-[22px] font-bold leading-tight tracking-tight text-[#031E49] tabular-nums">
            {value}
          </div>
          <div className="mt-1 truncate text-xs font-medium text-slate-500">{label}</div>
        </div>
        <ChevronRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-300" />
      </div>

      <div className="mt-3 flex items-end justify-between gap-2">
        <div className={`min-w-0 truncate text-[11px] font-semibold ${spark.subtextClass}`}>
          {subtext || '\u00A0'}
        </div>

        <svg
          viewBox="0 0 102 38"
          aria-hidden="true"
          className="h-8 w-20 shrink-0 overflow-visible"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={spark.stroke} stopOpacity="0.22" />
              <stop offset="100%" stopColor={spark.stroke} stopOpacity="0.01" />
            </linearGradient>
          </defs>
          <path d={spark.area} fill={`url(#${gradId})`} />
          <path
            d={spark.points}
            fill="none"
            stroke={spark.stroke}
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  )
}

// --- 4. Global Responsive Card Grid ---

export function NexCardGrid({
  cols = 4,
  className = '',
  children,
}: {
  cols?: 2 | 3 | 4 | 6
  className?: string
  children: ReactNode
}) {
  const gridCols: Record<2 | 3 | 4 | 6, string> = {
    2: 'sm:grid-cols-2',
    3: 'sm:grid-cols-2 lg:grid-cols-3',
    4: 'sm:grid-cols-2 lg:grid-cols-4',
    6: 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6',
  }
  return <div className={`grid gap-3.5 ${gridCols[cols]} ${className}`}>{children}</div>
}

// --- 5. Global Search Input ---

export interface NexSearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  value: string
  onChange: (value: string) => void
  onClear?: () => void
  containerClassName?: string
}

export function NexSearchInput({
  value,
  onChange,
  onClear,
  placeholder = 'Search...',
  containerClassName = '',
  className = '',
  ...rest
}: NexSearchInputProps) {
  return (
    <div className={`relative ${containerClassName}`}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full rounded-xl border border-slate-200/80 bg-[#F3F5F9] py-2 pl-9 pr-8 text-xs text-[#031E49] placeholder:text-slate-400 transition focus:border-[#0B5ED7] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B5ED7]/15 ${className}`}
        {...rest}
      />
      {value.length > 0 && (
        <button
          type="button"
          onClick={() => {
            onChange('')
            onClear?.()
          }}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  )
}

// --- 6. Global Data Table Shell ---

export interface NexTableProps {
  headers: Array<{ label: string; align?: 'left' | 'right' }>
  loading?: boolean
  loadingText?: string
  isEmpty?: boolean
  emptyTitle?: string
  emptyDescription?: string
  children: ReactNode
}

export function NexTable({
  headers,
  loading = false,
  loadingText = 'Loading records...',
  isEmpty = false,
  emptyTitle = 'No records found',
  emptyDescription = 'Matching records will appear here once available.',
  children,
}: NexTableProps) {
  if (loading) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white p-6 text-xs text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
        {loadingText}
      </div>
    )
  }

  if (isEmpty) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
        <div className="text-xs font-bold text-[#031E49]">{emptyTitle}</div>
        <p className="mt-1 text-[11px] text-slate-500">{emptyDescription}</p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(3,30,73,0.04)]">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] text-slate-500">
          <tr>
            {headers.map((h) => (
              <th
                key={h.label}
                className={`px-4 py-2.5 font-semibold ${h.align === 'right' ? 'text-right' : 'text-left'}`}
              >
                {h.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">{children}</tbody>
      </table>
    </div>
  )
}

// --- 7. Global Pagination Bar ---

export function NexPagination({
  page,
  totalPages,
  onPageChange,
}: {
  page: number
  totalPages: number
  onPageChange: (nextPage: number) => void
}) {
  if (totalPages <= 1) return null
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white px-4 py-2.5 text-xs">
      <span className="text-slate-500">
        Page <strong className="text-[#031E49]">{page}</strong> of{' '}
        <strong className="text-[#031E49]">{totalPages}</strong>
      </span>
      <div className="flex items-center gap-2">
        <NexButton
          type="button"
          variant="secondary"
          size="sm"
          icon={ChevronLeft}
          disabled={page <= 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
        >
          Previous
        </NexButton>
        <NexButton
          type="button"
          variant="secondary"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </NexButton>
      </div>
    </div>
  )
}
