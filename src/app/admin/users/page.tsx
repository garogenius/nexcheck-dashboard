'use client'

import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, CheckCircle2, Loader2, Search } from 'lucide-react'
import { AdminShell } from '@/components/layout/admin-shell'
import { useAuth } from '@/context/auth-context'
import { ApiClientError, adminApi } from '@/lib/api'
import type { AdminUserRow } from '@/lib/types'

type UserDetailData = Awaited<ReturnType<typeof adminApi.getUserDetail>>

export default function AdminUsersPage() {
  const { permissions, user: currentUser } = useAuth()
  const [users, setUsers] = useState<AdminUserRow[]>([])
  const [selectedUser, setSelectedUser] = useState<UserDetailData | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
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

  async function inspectUser(userId: string) {
    setDetailLoading(true)
    setError(null)
    try {
      const detail = await adminApi.getUserDetail(userId)
      setSelectedUser(detail)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load user details.')
    } finally {
      setDetailLoading(false)
    }
  }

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
      if (selectedUser?.id === target.id) {
        await inspectUser(target.id)
      }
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
      subtitle="Search registered customer and staff accounts, inspect profile and memberships, and enforce account status controls."
      requiredPermission="admin:users:read"
    >
      <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-3">
        <div className="relative min-w-[200px] flex-1">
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
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
        >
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

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white lg:col-span-7">
          {loading ? (
            <div className="flex items-center gap-2 p-6 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
              Loading users...
            </div>
          ) : users.length === 0 ? (
            <div className="p-6 text-xs text-slate-500">No users match the selected filters.</div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] text-slate-500">
                <tr>
                  <th className="px-3.5 py-2.5 font-semibold">User</th>
                  <th className="px-3.5 py-2.5 font-semibold">Account / Role</th>
                  <th className="px-3.5 py-2.5 font-semibold">Status</th>
                  <th className="px-3.5 py-2.5 font-semibold">Orgs</th>
                  <th className="px-3.5 py-2.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr
                    key={u.id}
                    className={selectedUser?.id === u.id ? 'bg-[#031E49]/[0.03]' : undefined}
                  >
                    <td className="px-3.5 py-2.5">
                      <div className="font-semibold text-[#031E49]">{u.fullName}</div>
                      <div className="text-[11px] text-slate-500">{u.email}</div>
                    </td>
                    <td className="px-3.5 py-2.5">
                      <div className="font-medium text-[#031E49]">
                        {u.isInternalAdmin
                          ? 'Internal Staff'
                          : u.accountType?.replace(/_/g, ' ') ?? 'Unassigned'}
                      </div>
                      <div className="text-[11px] text-slate-500">{u.role}</div>
                    </td>
                    <td className="px-3.5 py-2.5 font-semibold text-[#031E49]">
                      {u.accountStatus}
                    </td>
                    <td className="px-3.5 py-2.5 text-slate-600">{u.organizationsCount}</td>
                    <td className="px-3.5 py-2.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void inspectUser(u.id)}
                          className="font-semibold text-[#0B5ED7] hover:underline"
                        >
                          Inspect
                        </button>
                        {canSuspend && u.id !== currentUser?.id && (
                          <button
                            type="button"
                            disabled={busyId === u.id}
                            onClick={() => void handleToggleStatus(u)}
                            className={`rounded-md px-2 py-1 text-[11px] font-semibold ${
                              u.accountStatus === 'SUSPENDED'
                                ? 'bg-[#00B16A] text-white'
                                : 'border border-red-200 bg-red-50 text-red-700'
                            }`}
                          >
                            {u.accountStatus === 'SUSPENDED' ? 'Reactivate' : 'Suspend'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-5">
          {detailLoading ? (
            <div className="flex items-center gap-2 py-8 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
              Loading user detail...
            </div>
          ) : !selectedUser ? (
            <div className="py-10 text-center text-xs text-slate-500">
              Select Inspect on any user row to view their profile completion, organization
              memberships, and recent security activity.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="border-b border-slate-100 pb-2.5">
                <h2 className="text-sm font-bold text-[#031E49]">{selectedUser.fullName}</h2>
                <p className="text-[11px] text-slate-500">
                  {selectedUser.email} · {selectedUser.phoneNumber}
                </p>
              </div>

              <dl className="grid grid-cols-2 gap-2.5 text-xs">
                <div>
                  <dt className="text-slate-500">Role</dt>
                  <dd className="font-semibold text-[#031E49]">{selectedUser.role}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Account Status</dt>
                  <dd className="font-semibold text-[#031E49]">{selectedUser.accountStatus}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Onboarding</dt>
                  <dd className="font-semibold text-[#031E49]">{selectedUser.onboardingStatus}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">2FA Enabled</dt>
                  <dd className="font-semibold text-[#031E49]">
                    {selectedUser.twoFactorEnabled ? 'Enabled' : 'Not Configured'}
                  </dd>
                </div>
                {selectedUser.individualProfile && (
                  <>
                    <div>
                      <dt className="text-slate-500">Profile Completion</dt>
                      <dd className="font-semibold text-[#00B16A]">
                        {selectedUser.individualProfile.completionPercentage}%
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Location</dt>
                      <dd className="font-semibold text-[#031E49]">
                        {[
                          selectedUser.individualProfile.city,
                          selectedUser.individualProfile.state,
                          selectedUser.individualProfile.country,
                        ]
                          .filter(Boolean)
                          .join(', ') || '—'}
                      </dd>
                    </div>
                  </>
                )}
              </dl>

              <div className="border-t border-slate-100 pt-3">
                <h3 className="text-xs font-bold text-[#031E49]">
                  Organization Memberships ({selectedUser.memberships.length})
                </h3>
                {selectedUser.memberships.length === 0 ? (
                  <p className="mt-1.5 text-[11px] text-slate-500">No organization memberships.</p>
                ) : (
                  <div className="mt-2 space-y-1.5">
                    {selectedUser.memberships.map((m) => (
                      <div
                        key={m.id}
                        className="rounded-lg border border-slate-100 bg-[#F8FAFC] px-2.5 py-2 text-xs"
                      >
                        <div className="font-semibold text-[#031E49]">
                          {m.organization.legalName}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Role: {m.role} · {m.organization.verificationStatus} ·{' '}
                          {m.organization.status}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t border-slate-100 pt-3">
                <h3 className="text-xs font-bold text-[#031E49]">Recent Security Activity</h3>
                {selectedUser.recentActivity.length === 0 ? (
                  <p className="mt-1.5 text-[11px] text-slate-500">No recorded security activity.</p>
                ) : (
                  <div className="mt-2 max-h-48 divide-y divide-slate-100 overflow-y-auto text-[11px]">
                    {selectedUser.recentActivity.map((act) => (
                      <div key={act.id} className="py-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#031E49]">{act.action}</span>
                          <span className="text-slate-400">
                            {new Date(act.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="text-slate-500">
                          {act.outcome}
                          {act.ipAddress ? ` · ${act.ipAddress}` : ''}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  )
}
