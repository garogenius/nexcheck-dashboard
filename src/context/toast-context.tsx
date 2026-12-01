'use client'

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'

export type ToastType = 'success' | 'error' | 'info' | 'warning'

interface ToastItem {
  id: string
  type: ToastType
  title?: string
  message: string
}

interface ToastContextValue {
  push: (type: ToastType, message: string, title?: string) => void
  success: (message: string, title?: string) => void
  error: (message: string, title?: string) => void
  info: (message: string, title?: string) => void
  warning: (message: string, title?: string) => void
  dismiss: (id: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const push = useCallback(
    (type: ToastType, message: string, title?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
      setToasts((prev) => [...prev.slice(-3), { id, type, title, message }])
      if (typeof window !== 'undefined') {
        window.setTimeout(() => {
          setToasts((prev) => prev.filter((item) => item.id !== id))
        }, 4800)
      }
    },
    []
  )

  const value = useMemo<ToastContextValue>(
    () => ({
      push,
      success: (message, title) => push('success', message, title ?? 'Success'),
      error: (message, title) => push('error', message, title ?? 'Action Failed'),
      info: (message, title) => push('info', message, title ?? 'Notice'),
      warning: (message, title) => push('warning', message, title ?? 'Attention'),
      dismiss,
    }),
    [push, dismiss]
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifications"
        className="pointer-events-none fixed right-4 top-4 z-[100] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5"
      >
        {toasts.map((item) => {
          const borderAccent =
            item.type === 'success'
              ? 'border-l-[#00B16A]'
              : item.type === 'error'
                ? 'border-l-red-600'
                : item.type === 'warning'
                  ? 'border-l-amber-500'
                  : 'border-l-[#0B5ED7]'
          const iconColor =
            item.type === 'success'
              ? 'text-[#00B16A]'
              : item.type === 'error'
                ? 'text-red-600'
                : item.type === 'warning'
                  ? 'text-amber-600'
                  : 'text-[#0B5ED7]'
          const Icon =
            item.type === 'success'
              ? CheckCircle2
              : item.type === 'error' || item.type === 'warning'
                ? AlertCircle
                : Info

          return (
            <div
              key={item.id}
              role={item.type === 'error' ? 'alert' : 'status'}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border border-slate-200 border-l-4 ${borderAccent} bg-white px-3.5 py-3 shadow-lg shadow-[#031E49]/10`}
            >
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
              <div className="min-w-0 flex-1">
                {item.title && (
                  <div className="text-xs font-bold text-[#031E49]">{item.title}</div>
                )}
                <div className="mt-0.5 text-xs leading-snug text-slate-600">{item.message}</div>
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="Dismiss notification"
                className="rounded-md p-0.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    // Graceful fallback inside isolated unit tests rendered without ToastProvider
    const noop = () => {}
    return {
      push: noop,
      success: noop,
      error: noop,
      info: noop,
      warning: noop,
      dismiss: noop,
    }
  }
  return ctx
}
