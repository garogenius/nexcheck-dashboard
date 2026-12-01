'use client'

import { useCallback, useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { AdminShell } from '@/components/layout/admin-shell'
import { NexButton, NexCard, NexSearchInput, NexTable } from '@/components/ui/design-system'
import { useAuth } from '@/context/auth-context'
import { useToast } from '@/context/toast-context'
import { ApiClientError, adminApi } from '@/lib/api'
import type { AdminUserRow } from '@/lib/types'

type UserDetailData = Awaited<ReturnType<typeof adminApi.getUserDetail>>

export default function AdminUsersPage() {
  const { permissions, user: currentUser } = useAuth()
  const toast = useToast()

  const [users, setUsers] = useState<AdminUserRow[]>([])
  const [selectedUser, setSelectedUser] = useState<UserDetailData | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [accountType, setAccountType] = useState('')
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)

  const canSuspend = permissions.includes('admin:users:suspend')
  const canReviewKyc = permissions.includes('admin:orgs:review')

  const loadUsers = useCallback(async () => {
    setLoading(true)
    try {
      const list = await adminApi.listUsers({
        search: search || undefined,
        accountType: accountType || undefined,
        status: status || undefined,
      })
      setUsers(list)
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Unable to load users.')
    } finally {
      setLoading(false)
    }
  }, [search, accountType, status, toast])

  useEffect(() => {
    void loadUsers()
  }, [loadUsers])

  async function inspectUser(userId: string) {
    setDetailLoading(true)
    try {
      const detail = await adminApi.getUserDetail(userId)
      setSelectedUser(detail)
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Unable to load user details.')
    } finally {
      setDetailLoading(false)
    }
  }

  async function handleToggleStatus(target: AdminUserRow) {
    const nextStatus = target.accountStatus === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED'
    setBusyId(target.id)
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
      toast.success(`Account ${target.email} updated to ${nextStatus}.`)
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Unable to update user status.')
    } finally {
      setBusyId(null)
    }
  }

  async function handleReviewKyc(targetId: string, decision: 'APPROVED' | 'REJECTED') {
    setBusyId(targetId)
    try {
      await adminApi.reviewUserKyc(targetId, {
        kycStatus: decision,
        reviewNotes:
          decision === 'APPROVED'
            ? 'Customer KYC identity verified and approved by NexCheck Administrator.'
            : 'Customer KYC verification rejected during compliance review.',
      })
      await loadUsers()
      if (selectedUser?.id === targetId) {
        await inspectUser(targetId)
      }
      toast.success(`User KYC marked ${decision}.`)
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Unable to update user KYC status.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <AdminShell
      title="User Management"
      subtitle="Search registered customer and staff accounts, inspect profile and memberships, approve KYC, and enforce account status controls."
      requiredPermission="admin:users:read"
    >
      <NexCard>
        <div className="flex flex-wrap gap-2.5">
          <NexSearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by name, email, or organization..."
            containerClassName="min-w-[220px] flex-1"
          />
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
      </NexCard>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <NexTable
            headers={[
              { label: 'User' },
              { label: 'Account / Role' },
              { label: 'KYC' },
              { label: 'Status' },
              { label: 'Actions', align: 'right' },
            ]}
            loading={loading}
            loadingText="Loading users..."
            isEmpty={users.length === 0}
            emptyTitle="No matching users"
            emptyDescription="Try clearing or adjusting your search filters."
          >
            {users.map((u) => (
              <tr
                key={u.id}
                className={selectedUser?.id === u.id ? 'bg-[#031E49]/[0.04]' : 'hover:bg-[#F8FAFC]'}
              >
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
                <td className="px-4 py-2.5">
                  {u.isInternalAdmin ? (
                    <span className="text-[11px] text-slate-400">N/A</span>
                  ) : (
                    <span
                      className={`text-[11px] font-bold ${
                        u.kycStatus === 'APPROVED'
                          ? 'text-[#00B16A]'
                          : u.kycStatus === 'REJECTED'
                            ? 'text-red-600'
                            : 'text-amber-600'
                      }`}
                    >
                      {(u.kycStatus || 'UNVERIFIED').replace(/_/g, ' ')}
                    </span>
                  )}
                </td>
                <td className="px-4 py-2.5 font-semibold text-[#031E49]">{u.accountStatus}</td>
                <td className="px-4 py-2.5 text-right">
                  <div className="inline-flex items-center gap-2">
                    <NexButton
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => void inspectUser(u.id)}
                    >
                      Inspect
                    </NexButton>
                    {canSuspend && u.id !== currentUser?.id && (
                      <NexButton
                        type="button"
                        size="sm"
                        variant={u.accountStatus === 'SUSPENDED' ? 'emerald' : 'danger'}
                        disabled={busyId === u.id}
                        onClick={() => void handleToggleStatus(u)}
                      >
                        {u.accountStatus === 'SUSPENDED' ? 'Reactivate' : 'Suspend'}
                      </NexButton>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </NexTable>
        </div>

        <div className="lg:col-span-5">
          <NexCard
            title={selectedUser ? selectedUser.fullName : 'User Account Detail'}
            subtitle={
              selectedUser
                ? `${selectedUser.email} · ${selectedUser.phoneNumber}`
                : 'Select Inspect on any user row to view profile completion, KYC status, memberships, and recent activity.'
            }
          >
            {detailLoading ? (
              <div className="flex items-center gap-2 py-8 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
                Loading user detail...
              </div>
            ) : !selectedUser ? (
              <div className="py-8 text-center text-xs text-slate-500">No user selected.</div>
            ) : (
              <div className="space-y-4">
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
                    <dt className="text-slate-500">KYC Status</dt>
                    <dd
                      className={`font-bold ${
                        selectedUser.kycStatus === 'APPROVED'
                          ? 'text-[#00B16A]'
                          : selectedUser.kycStatus === 'REJECTED'
                            ? 'text-red-600'
                            : 'text-amber-600'
                      }`}
                    >
                      {selectedUser.isInternalAdmin
                        ? 'Internal Staff'
                        : (selectedUser.kycStatus || 'UNVERIFIED').replace(/_/g, ' ')}
                    </dd>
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
                      <div className="col-span-2">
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

                {canReviewKyc && !selectedUser.isInternalAdmin && (
                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    <div className="text-xs font-bold text-[#031E49]">Customer KYC Approval</div>
                    <div className="flex flex-wrap gap-2">
                      <NexButton
                        type="button"
                        size="sm"
                        variant="emerald"
                        disabled={busyId === selectedUser.id}
                        onClick={() => void handleReviewKyc(selectedUser.id, 'APPROVED')}
                      >
                        Approve KYC
                      </NexButton>
                      <NexButton
                        type="button"
                        size="sm"
                        variant="danger"
                        disabled={busyId === selectedUser.id}
                        onClick={() => void handleReviewKyc(selectedUser.id, 'REJECTED')}
                      >
                        Reject KYC
                      </NexButton>
                    </div>
                  </div>
                )}

                <div className="border-t border-slate-100 pt-3">
                  <h3 className="text-xs font-bold text-[#031E49]">
                    Organization Memberships ({selectedUser.memberships.length})
                  </h3>
                  {selectedUser.memberships.length === 0 ? (
                    <p className="mt-1.5 text-[11px] text-slate-500">
                      No organization memberships.
                    </p>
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
                    <p className="mt-1.5 text-[11px] text-slate-500">
                      No recorded security activity.
                    </p>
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
          </NexCard>
        </div>
      </div>
    </AdminShell>
  )
}
