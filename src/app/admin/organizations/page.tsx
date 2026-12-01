'use client'

import { useSearchParams } from 'next/navigation'
import { Suspense, useCallback, useEffect, useState, type FormEvent } from 'react'
import { AlertCircle, CheckCircle2, Loader2, Search } from 'lucide-react'
import { AdminShell } from '@/components/layout/admin-shell'
import { useAuth } from '@/context/auth-context'
import { ApiClientError, adminApi } from '@/lib/api'
import type { OrganizationProfileData } from '@/lib/types'

function AdminOrganizationsContent() {
  const searchParams = useSearchParams()
  const initialFilter = searchParams.get('filter') ?? ''
  const { permissions } = useAuth()
  const [orgs, setOrgs] = useState<OrganizationProfileData[]>([])
  const [selected, setSelected] = useState<OrganizationProfileData | null>(null)
  const [search, setSearch] = useState('')
  const [kind, setKind] = useState('')
  const [verificationStatus, setVerificationStatus] = useState(initialFilter)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [reviewDecision, setReviewDecision] = useState<'IN_REVIEW' | 'APPROVED' | 'REJECTED'>('APPROVED')
  const [reviewNotes, setReviewNotes] = useState('')

  const canReview = permissions.includes('admin:orgs:review')
  const canManageStatus = permissions.includes('admin:orgs:manage')

  useEffect(() => {
    setVerificationStatus(initialFilter)
  }, [initialFilter])

  const loadOrganizations = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const list = await adminApi.listOrganizations({
        search: search || undefined,
        kind: kind || undefined,
        verificationStatus: verificationStatus || undefined,
      })
      setOrgs(list)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load organizations.')
    } finally {
      setLoading(false)
    }
  }, [search, kind, verificationStatus])

  useEffect(() => {
    void loadOrganizations()
  }, [loadOrganizations])

  async function inspectOrg(orgId: string) {
    setError(null)
    try {
      const detail = await adminApi.getOrganizationDetail(orgId)
      setSelected(detail)
      setReviewNotes(detail.reviewNotes ?? '')
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load organization details.')
    }
  }

  async function handleSubmitReview(e: FormEvent) {
    e.preventDefault()
    if (!selected || busy) return
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await adminApi.reviewOrganization(selected.id, {
        verificationStatus: reviewDecision,
        reviewNotes: reviewNotes.trim(),
      })
      await loadOrganizations()
      await inspectOrg(selected.id)
      setNotice(`Compliance review saved (${reviewDecision}) for ${selected.legalName}.`)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to record compliance review.')
    } finally {
      setBusy(false)
    }
  }

  async function handleStatusToggle(org: OrganizationProfileData) {
    const nextStatus = org.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED'
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await adminApi.updateOrganizationStatus(org.id, {
        status: nextStatus,
        reason: `Organization ${nextStatus.toLowerCase()} by NexCheck administrator.`,
      })
      await loadOrganizations()
      if (selected?.id === org.id) await inspectOrg(org.id)
      setNotice(`Organization ${org.legalName} set to ${nextStatus}.`)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to update organization status.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AdminShell
      title="Organizations & Profile Review"
      subtitle="Review registered business and banking/enterprise profiles, manage status, and record compliance approval decisions."
      requiredPermission="admin:orgs:read"
    >
      <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search legal name, registration number, or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="nex-input py-2 pl-8.5 pr-3"
          />
        </div>
        <select value={kind} onChange={(e) => setKind(e.target.value)} className="nex-input w-44 px-3 py-2">
          <option value="">All Kinds</option>
          <option value="BUSINESS_CORPORATE">Business / Corporate</option>
          <option value="BANKING_ENTERPRISE">Banking / Enterprise</option>
        </select>
        <select
          value={verificationStatus}
          onChange={(e) => setVerificationStatus(e.target.value)}
          className="nex-input w-44 px-3 py-2"
        >
          <option value="">All Verification States</option>
          <option value="PENDING_REVIEW">Pending Review</option>
          <option value="IN_REVIEW">In Review</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
          <option value="UNVERIFIED">Unverified</option>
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

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white lg:col-span-7">
          {loading ? (
            <div className="flex items-center gap-2 p-6 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
              Loading organizations...
            </div>
          ) : orgs.length === 0 ? (
            <div className="p-6 text-xs text-slate-500">No organizations match your filter.</div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] text-slate-500">
                <tr>
                  <th className="px-3.5 py-2.5 font-semibold">Organization</th>
                  <th className="px-3.5 py-2.5 font-semibold">Kind</th>
                  <th className="px-3.5 py-2.5 font-semibold">Verification</th>
                  <th className="px-3.5 py-2.5 font-semibold">Status</th>
                  <th className="px-3.5 py-2.5 text-right font-semibold">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orgs.map((org) => (
                  <tr
                    key={org.id}
                    className={selected?.id === org.id ? 'bg-[#031E49]/[0.03]' : undefined}
                  >
                    <td className="px-3.5 py-2.5">
                      <div className="font-semibold text-[#031E49]">{org.legalName}</div>
                      <div className="text-[11px] text-slate-500">
                        {org.registrationNumber || 'No RC'} · {org.officialEmail}
                      </div>
                    </td>
                    <td className="px-3.5 py-2.5 text-slate-600">
                      {org.kind === 'BANKING_ENTERPRISE' ? 'Banking' : 'Business'}
                    </td>
                    <td className="px-3.5 py-2.5 font-semibold text-[#031E49]">
                      {org.verificationStatus}
                    </td>
                    <td className="px-3.5 py-2.5 text-slate-600">{org.status}</td>
                    <td className="px-3.5 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => void inspectOrg(org.id)}
                        className="font-semibold text-[#0B5ED7] hover:underline"
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-5">
          {!selected ? (
            <div className="py-10 text-center text-xs text-slate-500">
              Select an organization from the list to inspect its full profile and record a
              compliance review decision.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="border-b border-slate-100 pb-2.5">
                <h2 className="text-sm font-bold text-[#031E49]">{selected.legalName}</h2>
                <p className="text-[11px] text-slate-500">
                  {selected.kind.replace(/_/g, ' ')} · Verification: {selected.verificationStatus} ·
                  Status: {selected.status}
                </p>
              </div>

              <dl className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <dt className="text-slate-500">Registration No.</dt>
                  <dd className="font-semibold text-[#031E49]">{selected.registrationNumber || '—'}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Country</dt>
                  <dd className="font-semibold text-[#031E49]">{selected.countryOfRegistration}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-slate-500">Registered Address</dt>
                  <dd className="font-semibold text-[#031E49]">{selected.registeredAddress}</dd>
                </div>
                {selected.enterpriseProfile && (
                  <>
                    <div className="col-span-2">
                      <dt className="text-slate-500">Regulatory Authority & License</dt>
                      <dd className="font-semibold text-[#031E49]">
                        {selected.enterpriseProfile.regulatoryAuthority || '—'} ·{' '}
                        {selected.enterpriseProfile.licenseNumber || '—'}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-slate-500">Compliance Contact</dt>
                      <dd className="font-semibold text-[#031E49]">
                        {selected.enterpriseProfile.complianceContactName} (
                        {selected.enterpriseProfile.complianceContactEmail})
                      </dd>
                    </div>
                  </>
                )}
              </dl>

              {canReview && (
                <form
                  onSubmit={handleSubmitReview}
                  className="space-y-2.5 border-t border-slate-100 pt-3"
                >
                  <div className="text-xs font-bold text-[#031E49]">
                    Compliance Verification Decision
                  </div>
                  <select
                    value={reviewDecision}
                    onChange={(e) => setReviewDecision(e.target.value as typeof reviewDecision)}
                    className="nex-input px-3 py-2"
                  >
                    <option value="IN_REVIEW">Mark In Review</option>
                    <option value="APPROVED">Approve Organization</option>
                    <option value="REJECTED">Reject Organization</option>
                  </select>
                  <textarea
                    required
                    rows={3}
                    placeholder="Enter compliance review notes (required)..."
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    className="nex-input px-3 py-2"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full rounded-lg bg-[#031E49] px-3.5 py-2 text-xs font-bold text-white"
                  >
                    {busy ? 'Saving Decision...' : 'Record Compliance Decision'}
                  </button>
                </form>
              )}

              {canManageStatus && (
                <div className="border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleStatusToggle(selected)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#031E49] hover:bg-[#F8FAFC]"
                  >
                    {selected.status === 'SUSPENDED'
                      ? 'Reactivate Organization'
                      : 'Suspend Organization'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  )
}

export default function AdminOrganizationsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[#F8FAFC] text-xs font-semibold text-[#031E49]">
          Loading organizations review queue...
        </div>
      }
    >
      <AdminOrganizationsContent />
    </Suspense>
  )
}

