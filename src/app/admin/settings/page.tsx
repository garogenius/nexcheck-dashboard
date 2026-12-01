'use client'

import { useCallback, useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { AdminShell } from '@/components/layout/admin-shell'
import { useAuth } from '@/context/auth-context'
import { useToast } from '@/context/toast-context'
import { ApiClientError, adminApi } from '@/lib/api'
import type { PlatformSettingItem } from '@/lib/types'

export default function AdminSettingsPage() {
  const { permissions } = useAuth()
  const toast = useToast()
  const [settings, setSettings] = useState<PlatformSettingItem[]>([])
  const [loading, setLoading] = useState(true)
  const [busyKey, setBusyKey] = useState<string | null>(null)

  const canManage = permissions.includes('admin:settings:manage')

  const loadSettings = useCallback(async () => {
    setLoading(true)
    try {
      const list = await adminApi.getSettings()
      setSettings(list)
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Unable to load platform settings.')
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    void loadSettings()
  }, [loadSettings])

  async function handleToggleBoolean(item: PlatformSettingItem) {
    if (typeof item.value !== 'boolean') return
    setBusyKey(item.key)
    try {
      await adminApi.updateSetting({
        key: item.key,
        value: !item.value,
      })
      await loadSettings()
      toast.success(`Updated setting "${item.key}".`)
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Unable to update setting.')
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
