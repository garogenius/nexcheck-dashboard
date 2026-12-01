'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { AlertCircle, CheckCircle2, Loader2, UserPlus } from 'lucide-react'
import { AdminShell } from '@/components/layout/admin-shell'
import { useAuth } from '@/context/auth-context'
import { ApiClientError, adminApi } from '@/lib/api'
import type { InternalAdminRole, UserProfile } from '@/lib/types'

const ADMIN_ROLES: InternalAdminRole[] = [
  'SUPER_ADMIN',
  'PLATFORM_ADMIN',
  'COMPLIANCE_ADMIN',
  'TECHNICAL_ADMIN',
  'SUPPORT_ADMIN',
  'READ_ONLY_AUDITOR',
]

export default function AdminAdministratorsPage() {
  const { user: currentAdmin, permissions } = useAuth()
  const [admins, setAdmins] = useState<Array<UserProfile & { lastLoginAt: string | null }>>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<InternalAdminRole>('COMPLIANCE_ADMIN')

  const canManageAdmins = permissions.includes('admin:admins:manage')
  const canManageRoles = permissions.includes('admin:roles:manage')

  const loadAdmins = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const list = await adminApi.listAdministrators()
      setAdmins(list)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load administrators.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadAdmins()
  }, [loadAdmins])

  async function handleProvision(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await adminApi.provisionAdministrator({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        phoneNumber: phoneNumber.trim(),
        password,
        role,
      })
      setFullName('')
      setEmail('')
      setPhoneNumber('')
      setPassword('')
      await loadAdmins()
      setNotice('Internal administrator provisioned. Mandatory MFA enrollment applies on first sign-in.')
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to provision administrator.')
    } finally {
      setBusy(false)
    }
  }

  async function handleUpdateRole(adminId: string, nextRole: InternalAdminRole) {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await adminApi.updateAdministratorRole(adminId, {
        role: nextRole,
        reason: 'Role updated by Super Administrator.',
      })
      await loadAdmins()
      setNotice('Administrator role updated.')
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to update administrator role.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AdminShell
      title="Administrator Management"
      subtitle="Internal Nohby Technologies staff accounts with mandatory MFA and least-privilege role separation."
      requiredPermission="admin:admins:read"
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

      {canManageAdmins && (
        <form
          onSubmit={handleProvision}
          className="space-y-3 rounded-xl border border-slate-200 bg-white p-4"
        >
          <div className="text-xs font-bold text-[#031E49]">
            Provision Internal Administrator (Super Admin Only)
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            <input type="text" required placeholder="Full Name *" value={fullName} onChange={(e) => setFullName(e.target.value)} className="nex-input px-3 py-2" />
            <input type="email" required placeholder="Corporate Email *" value={email} onChange={(e) => setEmail(e.target.value)} className="nex-input px-3 py-2" />
            <input type="tel" required placeholder="Phone Number *" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} className="nex-input px-3 py-2" />
            <input type="password" required placeholder="Temporary Strong Password *" value={password} onChange={(e) => setPassword(e.target.value)} className="nex-input px-3 py-2" />
            <select value={role} onChange={(e) => setRole(e.target.value as InternalAdminRole)} className="nex-input px-3 py-2">
              {ADMIN_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#031E49] px-3.5 py-2 text-xs font-bold text-white"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Provision Administrator
            </button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <div className="flex items-center gap-2 p-6 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
            Loading administrators...
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] text-slate-500">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Administrator</th>
                <th className="px-4 py-2.5 font-semibold">Role</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
                <th className="px-4 py-2.5 font-semibold">MFA</th>
                <th className="px-4 py-2.5 font-semibold">Last Sign-In</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {admins.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-2.5">
                    <div className="font-semibold text-[#031E49]">{a.fullName}</div>
                    <div className="text-[11px] text-slate-500">{a.email}</div>
                  </td>
                  <td className="px-4 py-2.5">
                    {canManageRoles && a.id !== currentAdmin?.id ? (
                      <select
                        value={a.role}
                        onChange={(e) =>
                          void handleUpdateRole(a.id, e.target.value as InternalAdminRole)
                        }
                        disabled={busy}
                        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-[#031E49]"
                      >
                        {ADMIN_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="font-semibold text-[#031E49]">{a.role}</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-slate-600">{a.accountStatus}</td>
                  <td className="px-4 py-2.5 font-semibold text-[#00B16A]">
                    {a.twoFactorEnabled ? 'Enrolled' : 'Pending First Login'}
                  </td>
                  <td className="px-4 py-2.5 text-slate-500">
                    {a.lastLoginAt ? new Date(a.lastLoginAt).toLocaleString() : 'Never'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </AdminShell>
  )
}
