'use client'

import { useSearchParams } from 'next/navigation'
import { Suspense, useCallback, useEffect, useState, type FormEvent } from 'react'
import { ExternalLink, FileCheck2 } from 'lucide-react'
import { AdminShell } from '@/components/layout/admin-shell'
import { NexButton, NexCard, NexSearchInput, NexTable } from '@/components/ui/design-system'
import { useAuth } from '@/context/auth-context'
import { useToast } from '@/context/toast-context'
import { ApiClientError, adminApi } from '@/lib/api'
import type { OrganizationDocumentItem, OrganizationProfileData } from '@/lib/types'

function AdminOrganizationsContent() {
  const searchParams = useSearchParams()
  const initialFilter = searchParams.get('filter') ?? ''
  const { permissions } = useAuth()
  const toast = useToast()

  const [orgs, setOrgs] = useState<OrganizationProfileData[]>([])
  const [selected, setSelected] = useState<OrganizationProfileData | null>(null)
  const [search, setSearch] = useState('')
  const [kind, setKind] = useState('')
  const [verificationStatus, setVerificationStatus] = useState(initialFilter)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const [reviewDecision, setReviewDecision] = useState<'IN_REVIEW' | 'APPROVED' | 'REJECTED'>('APPROVED')
  const [reviewNotes, setReviewNotes] = useState('')
  const [approveOwnerKyc, setApproveOwnerKyc] = useState(true)
  const [docNotesById, setDocNotesById] = useState<Record<string, string>>({})

  const canReview = permissions.includes('admin:orgs:review')
  const canManageStatus = permissions.includes('admin:orgs:manage')

  useEffect(() => {
    setVerificationStatus(initialFilter)
  }, [initialFilter])

  const loadOrganizations = useCallback(async () => {
    setLoading(true)
    try {
      const list = await adminApi.listOrganizations({
        search: search || undefined,
        kind: kind || undefined,
        verificationStatus: verificationStatus || undefined,
      })
      setOrgs(list)
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Unable to load organizations.')
    } finally {
      setLoading(false)
    }
  }, [search, kind, verificationStatus, toast])

  useEffect(() => {
    void loadOrganizations()
  }, [loadOrganizations])

  async function inspectOrg(orgId: string) {
    try {
      const detail = await adminApi.getOrganizationDetail(orgId)
      setSelected(detail)
      setReviewNotes(detail.reviewNotes ?? '')
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Unable to load organization details.'
      )
    }
  }

  async function handleSubmitReview(e: FormEvent) {
    e.preventDefault()
    if (!selected || busy) return
    setBusy(true)
    try {
      await adminApi.reviewOrganization(selected.id, {
        verificationStatus: reviewDecision,
        reviewNotes: reviewNotes.trim(),
        ...(reviewDecision === 'APPROVED' ? { approveOwnerKyc } : {}),
      })
      await loadOrganizations()
      await inspectOrg(selected.id)
      toast.success(`Compliance review saved (${reviewDecision}) for ${selected.legalName}.`)
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Unable to record compliance review.'
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleDocumentDecision(
    doc: OrganizationDocumentItem,
    decision: 'APPROVED' | 'REJECTED'
  ) {
    if (!selected || busy) return
    const notes =
      (docNotesById[doc.id] ?? '').trim() ||
      (decision === 'APPROVED'
        ? 'Verified manually by Compliance Admin.'
        : 'Rejected during manual compliance verification.')
    setBusy(true)
    try {
      await adminApi.reviewDocument(doc.id, {
        reviewStatus: decision,
        reviewNotes: notes,
      })
      await inspectOrg(selected.id)
      toast.success(`${doc.documentTitle} marked ${decision}.`, 'Document Verified')
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Unable to review document.')
    } finally {
      setBusy(false)
    }
  }

  async function handleStatusToggle(org: OrganizationProfileData) {
    const nextStatus = org.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED'
    setBusy(true)
    try {
      await adminApi.updateOrganizationStatus(org.id, {
        status: nextStatus,
        reason: `Organization ${nextStatus.toLowerCase()} by NexCheck administrator.`,
      })
      await loadOrganizations()
      if (selected?.id === org.id) await inspectOrg(org.id)
      toast.success(`Organization ${org.legalName} set to ${nextStatus}.`)
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Unable to update organization status.'
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <AdminShell
      title="Organizations & Manual Document Review"
      subtitle="Inspect registered organizations, review corporate & regulatory filings, and approve KYB/KYC compliance decisions."
      requiredPermission="admin:orgs:read"
    >
      <NexCard>
        <div className="flex flex-wrap gap-2.5">
          <NexSearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search legal name, RC number, or email..."
            containerClassName="min-w-[220px] flex-1"
          />
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value)}
            className="nex-input w-44 px-3 py-2"
          >
            <option value="">All Kinds</option>
            <option value="BUSINESS_CORPORATE">Business / Corporate</option>
            <option value="BANKING_ENTERPRISE">Banking / Enterprise</option>
          </select>
          <select
            value={verificationStatus}
            onChange={(e) => setVerificationStatus(e.target.value)}
            className="nex-input w-48 px-3 py-2"
          >
            <option value="">All Verification States</option>
            <option value="PENDING_REVIEW">Pending Review</option>
            <option value="IN_REVIEW">In Review</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="UNVERIFIED">Unverified</option>
          </select>
        </div>
      </NexCard>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <NexTable
            headers={[
              { label: 'Organization' },
              { label: 'Kind' },
              { label: 'Verification' },
              { label: 'Status' },
              { label: 'Inspect', align: 'right' },
            ]}
            loading={loading}
            loadingText="Loading organizations..."
            isEmpty={orgs.length === 0}
            emptyTitle="No matching organizations"
            emptyDescription="Adjust your search query or verification status filter."
          >
            {orgs.map((org) => (
              <tr
                key={org.id}
                className={selected?.id === org.id ? 'bg-[#031E49]/[0.04]' : 'hover:bg-[#F8FAFC]'}
              >
                <td className="px-4 py-2.5">
                  <div className="font-semibold text-[#031E49]">{org.legalName}</div>
                  <div className="text-[11px] text-slate-500">
                    {org.registrationNumber || 'No RC'} · {org.officialEmail}
                  </div>
                </td>
                <td className="px-4 py-2.5 text-slate-600">
                  {org.kind === 'BANKING_ENTERPRISE' ? 'Banking' : 'Business'}
                </td>
                <td className="px-4 py-2.5 font-semibold text-[#031E49]">
                  {org.verificationStatus}
                </td>
                <td className="px-4 py-2.5 text-slate-600">{org.status}</td>
                <td className="px-4 py-2.5 text-right">
                  <NexButton
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => void inspectOrg(org.id)}
                  >
                    Review
                  </NexButton>
                </td>
              </tr>
            ))}
          </NexTable>
        </div>

        <div className="lg:col-span-5">
          <NexCard
            title={selected ? selected.legalName : 'Organization & Document Inspection'}
            subtitle={
              selected
                ? `${selected.kind.replace(/_/g, ' ')} · KYB: ${selected.verificationStatus} · Status: ${selected.status}`
                : 'Select Review on any organization row to inspect details and manually verify uploaded corporate documents.'
            }
          >
            {!selected ? (
              <div className="py-8 text-center text-xs text-slate-500">
                No organization selected.
              </div>
            ) : (
              <div className="space-y-4">
                <dl className="grid grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <dt className="text-slate-500">Registration No.</dt>
                    <dd className="font-semibold text-[#031E49]">
                      {selected.registrationNumber || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">TIN (Digits)</dt>
                    <dd className="font-mono font-semibold text-[#031E49]">
                      {selected.tinNumber || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">State / Country</dt>
                    <dd className="font-semibold text-[#031E49]">
                      {[selected.state, selected.countryOfRegistration].filter(Boolean).join(', ')}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Owner Account KYC</dt>
                    <dd
                      className={`font-bold ${
                        selected.createdBy?.kycStatus === 'APPROVED'
                          ? 'text-[#00B16A]'
                          : selected.createdBy?.kycStatus === 'REJECTED'
                            ? 'text-red-600'
                            : 'text-amber-600'
                      }`}
                    >
                      {(selected.createdBy?.kycStatus || 'UNVERIFIED').replace(/_/g, ' ')}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-slate-500">Registered Address</dt>
                    <dd className="font-semibold text-[#031E49]">{selected.registeredAddress}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-slate-500">Proof of Address</dt>
                    <dd className="font-semibold text-[#031E49]">
                      {selected.proofOfAddressType === 'METER_NUMBER' ? (
                        <span className="font-mono">
                          Meter No: {selected.proofOfAddressMeterNumber || '—'}
                        </span>
                      ) : selected.proofOfAddressUrl ? (
                        <a
                          href={selected.proofOfAddressUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#0B5ED7] hover:underline"
                        >
                          {(selected.proofOfAddressType || 'Document').replace(/_/g, ' ')} — View
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        '—'
                      )}
                    </dd>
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

                {/* Manual Verification of Uploaded CAC & Corporate Documents */}
                <div className="border-t border-slate-100 pt-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#031E49]">
                    <FileCheck2 className="h-4 w-4 text-[#00B16A]" />
                    Uploaded Corporate Documents ({selected.documents?.length ?? 0})
                  </div>
                  {!selected.documents || selected.documents.length === 0 ? (
                    <p className="mt-1.5 text-[11px] text-slate-500">
                      No CAC or corporate documents uploaded yet.
                    </p>
                  ) : (
                    <div className="mt-2 space-y-2.5">
                      {selected.documents.map((doc) => (
                        <div
                          key={doc.id}
                          className="space-y-2 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-semibold text-[#031E49]">
                                {doc.documentTitle}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {doc.documentType.replace(/_/g, ' ')} ·{' '}
                                <span
                                  className={`font-bold ${
                                    doc.reviewStatus === 'APPROVED'
                                      ? 'text-[#00B16A]'
                                      : doc.reviewStatus === 'REJECTED'
                                        ? 'text-red-600'
                                        : 'text-amber-600'
                                  }`}
                                >
                                  {doc.reviewStatus}
                                </span>
                              </div>
                            </div>
                            <a
                              href={doc.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#0B5ED7] hover:underline"
                            >
                              View File
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>

                          {canReview && (
                            <div className="space-y-2 pt-1">
                              <input
                                type="text"
                                placeholder="Manual verification note (e.g. Verified CAC RC number)..."
                                value={docNotesById[doc.id] ?? doc.reviewNotes ?? ''}
                                onChange={(e) =>
                                  setDocNotesById((prev) => ({
                                    ...prev,
                                    [doc.id]: e.target.value,
                                  }))
                                }
                                className="nex-input bg-white px-2.5 py-1.5 text-[11px]"
                              />
                              <div className="flex items-center gap-2">
                                <NexButton
                                  type="button"
                                  size="sm"
                                  variant="emerald"
                                  disabled={busy}
                                  onClick={() => void handleDocumentDecision(doc, 'APPROVED')}
                                >
                                  Approve Document
                                </NexButton>
                                <NexButton
                                  type="button"
                                  size="sm"
                                  variant="danger"
                                  disabled={busy}
                                  onClick={() => void handleDocumentDecision(doc, 'REJECTED')}
                                >
                                  Reject Document
                                </NexButton>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {canReview && (
                  <form
                    onSubmit={handleSubmitReview}
                    className="space-y-2.5 border-t border-slate-100 pt-3"
                  >
                    <div className="text-xs font-bold text-[#031E49]">
                      Overall Organization KYB & KYC Decision
                    </div>
                    <select
                      value={reviewDecision}
                      onChange={(e) =>
                        setReviewDecision(e.target.value as typeof reviewDecision)
                      }
                      className="nex-input px-3 py-2"
                    >
                      <option value="IN_REVIEW">Mark In Review</option>
                      <option value="APPROVED">Approve Organization KYB</option>
                      <option value="REJECTED">Reject Organization KYB</option>
                    </select>
                    {reviewDecision === 'APPROVED' && (
                      <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-[11px] font-medium text-[#031E49]">
                        <input
                          type="checkbox"
                          checked={approveOwnerKyc}
                          onChange={(e) => setApproveOwnerKyc(e.target.checked)}
                          className="h-3.5 w-3.5 accent-[#00B16A]"
                        />
                        Also approve Organization Owner KYC (unlocks Live API key creation)
                      </label>
                    )}
                    <textarea
                      required
                      rows={3}
                      placeholder="Enter compliance review notes (required)..."
                      value={reviewNotes}
                      onChange={(e) => setReviewNotes(e.target.value)}
                      className="nex-input px-3 py-2"
                    />
                    <NexButton type="submit" variant="primary" loading={busy} className="w-full">
                      Record Compliance Decision
                    </NexButton>
                  </form>
                )}

                {canManageStatus && (
                  <div className="border-t border-slate-100 pt-3">
                    <NexButton
                      type="button"
                      variant="secondary"
                      disabled={busy}
                      onClick={() => void handleStatusToggle(selected)}
                      className="w-full"
                    >
                      {selected.status === 'SUSPENDED'
                        ? 'Reactivate Organization'
                        : 'Suspend Organization'}
                    </NexButton>
                  </div>
                )}
              </div>
            )}
          </NexCard>
        </div>
      </div>
    </AdminShell>
  )
}

export default function AdminOrganizationsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[#F5F7FB] text-xs font-semibold text-[#031E49]">
          Loading organizations review queue...
        </div>
      }
    >
      <AdminOrganizationsContent />
    </Suspense>
  )
}
