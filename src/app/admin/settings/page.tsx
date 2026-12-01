'use client'

import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import { AdminShell } from '@/components/layout/admin-shell'
import { useAuth } from '@/context/auth-context'
import { ApiClientError, adminApi } from '@/lib/api'
import type { PlatformSettingItem } from '@/lib/types'

export default function AdminSettingsPage() {
  const { permissions } = useAuth()
  const [settings, setSettings] = useState<PlatformSettingItem[]>([])
  const [loading, setLoading] = useState(true)
  const [busyKey, setBusyKey] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const canManage = permissions.includes('admin:settings:manage')

  const loadSettings = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const list = await adminApi.getSettings()
      setSettings(list)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load platform settings.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadSettings()
  }, [loadSettings])

  async function handleToggleBoolean(item: PlatformSettingItem) {
    if (typeof item.value !== 'boolean') return
    setBusyKey(item.key)
    setError(null)
    setNotice(null)
    try {
      await adminApi.updateSetting({
        key: item.key,
        value: !item.value,
      })
      await loadSettings()
      setNotice(`Updated setting "${item.key}".`)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to update setting.')
    } finally {
      setBusyKey(null)
    }
  }

  return (
    <AdminShell
      title="Platform Settings"
      subtitle="Core onboarding, security, and organization governance policies stored in PostgreSQL."
      requiredPermission="admin:settings:read"
    >
      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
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

      <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <div className="flex items-center gap-2 p-6 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
            Loading platform settings...
          </div>
        ) : (
          settings.map((item) => (
            <div key={item.key} className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
              <div className="min-w-0 flex-1">
                <div className="font-mono font-bold text-[#031E49]">{item.key}</div>
                {item.description && (
                  <p className="mt-0.5 text-[11px] text-slate-500">{item.description}</p>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span className="font-semibold text-[#031E49]">
                  {typeof item.value === 'boolean'
                    ? item.value
                      ? 'Enabled'
                      : 'Disabled'
                    : JSON.stringify(item.value)}
                </span>
                {canManage && typeof item.value === 'boolean' && (
                  <button
                    type="button"
                    disabled={busyKey === item.key}
                    onClick={() => void handleToggleBoolean(item)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-[#031E49] hover:bg-[#F8FAFC]"
                  >
                    {busyKey === item.key ? 'Saving...' : item.value ? 'Disable' : 'Enable'}
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </AdminShell>
  )
}
