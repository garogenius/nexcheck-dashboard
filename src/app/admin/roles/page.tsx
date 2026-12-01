'use client'

import { useEffect, useState } from 'react'
import { AlertCircle, Loader2 } from 'lucide-react'
import { AdminShell } from '@/components/layout/admin-shell'
import { ApiClientError, adminApi } from '@/lib/api'
import type { RolePermissionMatrixData } from '@/lib/types'

export default function AdminRolesPage() {
  const [matrix, setMatrix] = useState<RolePermissionMatrixData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    adminApi
      .getRoles()
      .then((res) => {
        if (!cancelled) setMatrix(res)
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiClientError ? err.message : 'Unable to load role matrix.')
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
      title="Roles & Permissions"
      subtitle="Authoritative backend-enforced permission matrix for internal administrators and customer organization roles."
      requiredPermission="admin:roles:read"
    >
      {loading ? (
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-6 text-xs text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
          Loading permission matrix...
        </div>
      ) : error ? (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : matrix ? (
        <div className="space-y-5">
          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="text-sm font-bold text-[#031E49]">Internal Administration Roles</h2>
            <div className="mt-3 divide-y divide-slate-100 text-xs">
              {matrix.adminRoles.map((entry) => (
                <div key={entry.role} className="py-3">
                  <div className="font-bold text-[#031E49]">{entry.role}</div>
                  <div className="mt-1 font-mono text-[11px] leading-relaxed text-slate-600">
                    {entry.permissions.join(', ')}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="text-sm font-bold text-[#031E49]">Customer Organization Membership Roles</h2>
            <div className="mt-3 divide-y divide-slate-100 text-xs">
              {matrix.organizationRoles.map((entry) => (
                <div key={entry.role} className="py-3">
                  <div className="font-bold text-[#031E49]">{entry.role}</div>
                  <div className="mt-1 font-mono text-[11px] leading-relaxed text-slate-600">
                    {entry.permissions.join(', ')}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : null}
    </AdminShell>
  )
}
