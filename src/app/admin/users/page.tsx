'use client'

import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, CheckCircle2, Loader2, Search } from 'lucide-react'
import { AdminShell } from '@/components/layout/admin-shell'
import { useAuth } from '@/context/auth-context'
import { ApiClientError, adminApi } from '@/lib/api'
import type { AdminUserRow } from '@/lib/types'

export default function AdminUsersPage() {
  const { permissions, user: currentUser } = useAuth()
  const [users, setUsers] = useState<AdminUserRow[]>([])
  const [search, setSearch] = useState('')
  const [accountType, setAccountType] = useState('')
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const canSuspend = permissions.includes('admin:users:suspend')

  const loadUsers = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const list = await adminApi.listUsers({
        search: search || undefined,
        accountType: accountType || undefined,
        status: status || undefined,
      })
      setUsers(list)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load users.')
    } finally {
      setLoading(false)
    }
  }, [search, accountType, status])

  useEffect(() => {
    void loadUsers()
  }, [loadUsers])

  async function handleToggleStatus(target: AdminUserRow) {
    const nextStatus = target.accountStatus === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED'
    setBusyId(target.id)
    setError(null)
    setNotice(null)
    try {
      await adminApi.updateUserStatus(target.id, {
        accountStatus: nextStatus,
        reason:
          nextStatus === 'SUSPENDED'
            ? 'Suspended by internal NexCheck administrator.'
            : 'Reactivated by internal NexCheck administrator.',
      })
      await loadUsers()
      setNotice(`Account ${target.email} updated to ${nextStatus}.`)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to update user status.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <AdminShell
      title="User Management"
      subtitle="Search registered customer and staff accounts and enforce account status controls."
      requiredPermission="admin:users:read"
    >
      <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, email, or organization..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="nex-input py-2 pl-8.5 pr-3"
          />
        </div>
        <select
          value={accountType}
          onChange={(e) => setAccountType(e.target.value)}
          className="nex-input w-44 px-3 py-2"
        >
          <option value="">All Account Types</option>
          <option value="INDIVIDUAL">Individual</option>
          <option value="BUSINESS_CORPORATE">Business / Corporate</option>
          <option value="BANKING_ENTERPRISE">Banking / Enterprise</option>
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="nex-input w-44 px-3 py-2"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="PENDING_VERIFICATION">Pending Verification</option>
          <option value="SUSPENDED">Suspended</option>
          <option value="LOCKED">Locked</option>
        </select>
      </div>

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

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <div className="flex items-center gap-2 p-6 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
            Loading users...
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] text-slate-500">
              <tr>
                <th className="px-4 py-2.5 font-semibold">User</th>
                <th className="px-4 py-2.5 font-semibold">Account Type / Role</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
                <th className="px-4 py-2.5 font-semibold">Orgs</th>
                <th className="px-4 py-2.5 font-semibold">Onboarding</th>
                <th className="px-4 py-2.5 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-2.5">
                    <div className="font-semibold text-[#031E49]">{u.fullName}</div>
                    <div className="text-[11px] text-slate-500">{u.email}</div>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="font-medium text-[#031E49]">
                      {u.isInternalAdmin
                        ? 'Internal Staff'
                        : u.accountType?.replace(/_/g, ' ') ?? 'Unassigned'}
                    </div>
                    <div className="text-[11px] text-slate-500">{u.role}</div>
                  </td>
                  <td className="px-4 py-2.5 font-semibold text-[#031E49]">{u.accountStatus}</td>
                  <td className="px-4 py-2.5 text-slate-600">{u.organizationsCount}</td>
                  <td className="px-4 py-2.5 text-slate-600">{u.onboardingStatus}</td>
                  <td className="px-4 py-2.5 text-right">
                    {canSuspend && u.id !== currentUser?.id ? (
                      <button
                        type="button"
                        disabled={busyId === u.id}
                        onClick={() => void handleToggleStatus(u)}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                          u.accountStatus === 'SUSPENDED'
                            ? 'bg-[#00B16A] text-white'
                            : 'border border-red-200 bg-red-50 text-red-700'
                        }`}
                      >
                        {u.accountStatus === 'SUSPENDED' ? 'Reactivate' : 'Suspend'}
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400">—</span>
                    )}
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
