'use client'

import { useSearchParams } from 'next/navigation'
import { Suspense, useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  AlertCircle,
  Archive,
  Building2,
  Check,
  CheckCircle2,
  Landmark,
  Loader2,
  Plus,
  Save,
  Star,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react'
import { CustomerShell } from '@/components/layout/customer-shell'
import { ImageUploadField } from '@/components/ui/image-upload-field'
import { useAuth } from '@/context/auth-context'
import { ApiClientError, organizationsApi } from '@/lib/api'
import { BUSINESS_INDUSTRIES } from '@/lib/industries'
import type {
  OrganizationMemberData,
  OrganizationProfileData,
  OrganizationRole,
} from '@/lib/types'

function OrganizationsContent() {
  const searchParams = useSearchParams()
  const { user, restoreSession } = useAuth()

  const [organizations, setOrganizations] = useState<OrganizationProfileData[]>([])
  const [activeOrgId, setActiveOrgId] = useState<string | null>(null)
  const [defaultOrgId, setDefaultOrgId] = useState<string | null>(null)
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'details' | 'members'>('details')
  const [showCreateForm, setShowCreateForm] = useState(false)

  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  // Members state for selected org
  const [members, setMembers] = useState<OrganizationMemberData[]>([])
  const [membersLoading, setMembersLoading] = useState(false)
  const [newMemberEmail, setNewMemberEmail] = useState('')
  const [newMemberRole, setNewMemberRole] = useState<OrganizationRole>('DEVELOPER')

  // Edit form state for selected org
  const [editLegalName, setEditLegalName] = useState('')
  const [editTradingName, setEditTradingName] = useState('')
  const [editIndustry, setEditIndustry] = useState('')
  const [editOfficialEmail, setEditOfficialEmail] = useState('')
  const [editOfficialPhone, setEditOfficialPhone] = useState('')
  const [editWebsite, setEditWebsite] = useState('')
  const [editRegisteredAddress, setEditRegisteredAddress] = useState('')
  const [editOperationalAddress, setEditOperationalAddress] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editLogoUrl, setEditLogoUrl] = useState('')

  // Create new business form state
  const [createLegalName, setCreateLegalName] = useState('')
  const [createTradingName, setCreateTradingName] = useState('')
  const [createBusinessType, setCreateBusinessType] = useState('Limited Liability Company')
  const [createIndustry, setCreateIndustry] = useState('')
  const [createCountry, setCreateCountry] = useState('Nigeria')
  const [createRegNumber, setCreateRegNumber] = useState('')
  const [createEmail, setCreateEmail] = useState('')
  const [createPhone, setCreatePhone] = useState('')
  const [createWebsite, setCreateWebsite] = useState('')
  const [createAddress, setCreateAddress] = useState('')
  const [createRepName, setCreateRepName] = useState('')
  const [createRepTitle, setCreateRepTitle] = useState('Director')
  const [createRepEmail, setCreateRepEmail] = useState('')
  const [createRepPhone, setCreateRepPhone] = useState('')

  useEffect(() => {
    if (searchParams?.get('create') === '1') {
      setShowCreateForm(true)
    }
  }, [searchParams])

  const loadOrganizations = useCallback(async (preferredId?: string) => {
    setLoading(true)
    setError(null)
    try {
      const data = await organizationsApi.list(false)
      setOrganizations(data.organizations)
      setActiveOrgId(data.activeOrganizationId)
      setDefaultOrgId(data.defaultOrganizationId)

      const nextSelected =
        preferredId && data.organizations.some((o) => o.id === preferredId)
          ? preferredId
          : data.activeOrganizationId && data.organizations.some((o) => o.id === data.activeOrganizationId)
            ? data.activeOrganizationId
            : data.organizations[0]?.id ?? null

      setSelectedOrgId(nextSelected)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load organizations.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!user || user.isInternalAdmin) return
    setCreateRepName(user.fullName)
    setCreateRepEmail(user.email)
    setCreateRepPhone(user.phoneNumber)
    void loadOrganizations()
  }, [user, loadOrganizations])

  const selectedOrg = organizations.find((o) => o.id === selectedOrgId) ?? null

  useEffect(() => {
    if (!selectedOrg) return
    setEditLegalName(selectedOrg.legalName)
    setEditTradingName(selectedOrg.tradingName ?? '')
    setEditIndustry(selectedOrg.industry ?? '')
    setEditOfficialEmail(selectedOrg.officialEmail)
    setEditOfficialPhone(selectedOrg.officialPhone)
    setEditWebsite(selectedOrg.website ?? '')
    setEditRegisteredAddress(selectedOrg.registeredAddress)
    setEditOperationalAddress(selectedOrg.operationalAddress ?? '')
    setEditDescription(selectedOrg.description ?? '')
    setEditLogoUrl(selectedOrg.logoUrl ?? '')
  }, [selectedOrg])

  const loadMembers = useCallback(async (orgId: string) => {
    setMembersLoading(true)
    try {
      const list = await organizationsApi.listMembers(orgId)
      setMembers(list)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load organization members.')
    } finally {
      setMembersLoading(false)
    }
  }, [])

  useEffect(() => {
    if (selectedOrgId && activeTab === 'members') {
      void loadMembers(selectedOrgId)
    }
  }, [selectedOrgId, activeTab, loadMembers])

  async function handleSwitchActive(orgId: string) {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await organizationsApi.switchActive(orgId)
      await restoreSession()
      await loadOrganizations(orgId)
      setNotice('Active organization context switched.')
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to switch organization.')
    } finally {
      setBusy(false)
    }
  }

  async function handleSetDefault(orgId: string) {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await organizationsApi.setDefault(orgId)
      await restoreSession()
      await loadOrganizations(orgId)
      setNotice('Default business updated.')
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to set default organization.')
    } finally {
      setBusy(false)
    }
  }

  async function handleArchive(orgId: string, name: string) {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await organizationsApi.archive(orgId)
      await restoreSession()
      await loadOrganizations()
      setNotice(`Archived "${name}".`)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to archive organization.')
    } finally {
      setBusy(false)
    }
  }

  async function handleSaveDetails(e: FormEvent) {
    e.preventDefault()
    if (!selectedOrg || busy) return
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await organizationsApi.update(selectedOrg.id, {
        legalName: editLegalName.trim(),
        tradingName: editTradingName.trim() || null,
        industry: editIndustry.trim() || null,
        officialEmail: editOfficialEmail.trim(),
        officialPhone: editOfficialPhone.trim(),
        website: editWebsite.trim() || null,
        registeredAddress: editRegisteredAddress.trim(),
        operationalAddress: editOperationalAddress.trim() || null,
        description: editDescription.trim() || null,
        logoUrl: editLogoUrl.trim() || null,
      })
      await loadOrganizations(selectedOrg.id)
      setNotice('Organization profile saved.')
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to update organization.')
    } finally {
      setBusy(false)
    }
  }

  async function handleCreateBusiness(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const created = await organizationsApi.create({
        kind: 'BUSINESS_CORPORATE',
        legalName: createLegalName.trim(),
        tradingName: createTradingName.trim() || null,
        businessType: createBusinessType.trim(),
        industry: createIndustry.trim(),
        countryOfRegistration: createCountry.trim(),
        registrationNumber: createRegNumber.trim(),
        officialEmail: createEmail.trim(),
        officialPhone: createPhone.trim(),
        website: createWebsite.trim() || null,
        registeredAddress: createAddress.trim(),
        authorizedRepresentative: {
          fullName: createRepName.trim(),
          title: createRepTitle.trim(),
          email: createRepEmail.trim(),
          phone: createRepPhone.trim(),
        },
        submitForReview: true,
      })
      setShowCreateForm(false)
      setCreateLegalName('')
      setCreateTradingName('')
      setCreateIndustry('')
      setCreateRegNumber('')
      setCreateEmail('')
      setCreatePhone('')
      setCreateWebsite('')
      setCreateAddress('')
      await restoreSession()
      await loadOrganizations(created.id)
      setNotice(`Created business profile "${created.legalName}" under your account.`)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to create business profile.')
    } finally {
      setBusy(false)
    }
  }

  async function handleAddMember(e: FormEvent) {
    e.preventDefault()
    if (!selectedOrg || busy) return
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await organizationsApi.addMember(selectedOrg.id, {
        email: newMemberEmail.trim().toLowerCase(),
        role: newMemberRole,
      })
      setNewMemberEmail('')
      await loadMembers(selectedOrg.id)
      setNotice('Member added to organization.')
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to add member.')
    } finally {
      setBusy(false)
    }
  }

  async function handleRoleChange(memberId: string, role: OrganizationRole) {
    if (!selectedOrg) return
    setBusy(true)
    setError(null)
    try {
      await organizationsApi.updateMemberRole(selectedOrg.id, memberId, role)
      await loadMembers(selectedOrg.id)
      setNotice('Member role updated.')
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to update member role.')
    } finally {
      setBusy(false)
    }
  }

  async function handleRemoveMember(memberId: string) {
    if (!selectedOrg) return
    setBusy(true)
    setError(null)
    try {
      await organizationsApi.removeMember(selectedOrg.id, memberId)
      await loadMembers(selectedOrg.id)
      setNotice('Member removed.')
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to remove member.')
    } finally {
      setBusy(false)
    }
  }

  const canCreateMoreBusinesses =
    user?.accountType === 'BUSINESS_CORPORATE' || user?.accountType === 'BANKING_ENTERPRISE'
  const canEditSelected =
    selectedOrg?.membership?.role === 'OWNER' || selectedOrg?.membership?.role === 'ADMIN'
  const canManageRoles = selectedOrg?.membership?.role === 'OWNER'
  const canManageMembers =
    selectedOrg?.membership?.role === 'OWNER' || selectedOrg?.membership?.role === 'ADMIN'

  return (
    <CustomerShell
      title="Organizations & Multi-Business Management"
      subtitle="Manage all business and institutional profiles under your single NexCheck account with isolated roles and independent verification statuses."
      onActiveOrganizationChange={(orgId) => void loadOrganizations(orgId)}
    >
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

      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-slate-600">
          Associated Organizations: <strong className="text-[#031E49]">{organizations.length}</strong>
        </div>
        {canCreateMoreBusinesses && (
          <button
            type="button"
            onClick={() => setShowCreateForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#031E49] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#061224]"
          >
            <Plus className="h-3.5 w-3.5" />
            {showCreateForm ? 'Close New Business Form' : 'Create Business Profile'}
          </button>
        )}
      </div>

      {/* Create Additional Business Profile Panel */}
      {showCreateForm && canCreateMoreBusinesses && (
        <form
          onSubmit={handleCreateBusiness}
          className="space-y-3 rounded-xl border border-[#031E49]/20 bg-white p-5"
        >
          <div>
            <h2 className="text-sm font-bold text-[#031E49]">Create Additional Business Profile</h2>
            <p className="text-[11px] text-slate-500">
              Add another company under your existing login account ({user?.email}).
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <input type="text" required placeholder="Business Legal Name *" value={createLegalName} onChange={(e) => setCreateLegalName(e.target.value)} className="nex-input px-3 py-2" />
            <input type="text" placeholder="Trading Name" value={createTradingName} onChange={(e) => setCreateTradingName(e.target.value)} className="nex-input px-3 py-2" />
            <input type="text" required placeholder="Business Type *" value={createBusinessType} onChange={(e) => setCreateBusinessType(e.target.value)} className="nex-input px-3 py-2" />
            <select required aria-label="Industry" value={createIndustry} onChange={(e) => setCreateIndustry(e.target.value)} className="nex-input bg-white px-3 py-2">
              <option value="">Industry *</option>
              {BUSINESS_INDUSTRIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <input type="text" required placeholder="Country *" value={createCountry} onChange={(e) => setCreateCountry(e.target.value)} className="nex-input px-3 py-2" />
            <input type="text" required placeholder="Registration Number (RC/BN) *" value={createRegNumber} onChange={(e) => setCreateRegNumber(e.target.value)} className="nex-input px-3 py-2" />
            <input type="email" required placeholder="Business Email *" value={createEmail} onChange={(e) => setCreateEmail(e.target.value)} className="nex-input px-3 py-2" />
            <input type="tel" required placeholder="Business Phone *" value={createPhone} onChange={(e) => setCreatePhone(e.target.value)} className="nex-input px-3 py-2" />
            <input type="url" placeholder="Website (https://...)" value={createWebsite} onChange={(e) => setCreateWebsite(e.target.value)} className="nex-input px-3 py-2" />
            <input type="text" required placeholder="Registered Address *" value={createAddress} onChange={(e) => setCreateAddress(e.target.value)} className="nex-input px-3 py-2 sm:col-span-2 lg:col-span-3" />
            <input type="text" required placeholder="Authorized Rep Full Name *" value={createRepName} onChange={(e) => setCreateRepName(e.target.value)} className="nex-input px-3 py-2" />
            <input type="text" required placeholder="Authorized Rep Title *" value={createRepTitle} onChange={(e) => setCreateRepTitle(e.target.value)} className="nex-input px-3 py-2" />
            <input type="email" required placeholder="Authorized Rep Email *" value={createRepEmail} onChange={(e) => setCreateRepEmail(e.target.value)} className="nex-input px-3 py-2" />
            <input type="tel" required placeholder="Authorized Rep Phone *" value={createRepPhone} onChange={(e) => setCreateRepPhone(e.target.value)} className="nex-input px-3 py-2" />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#031E49]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#00B16A] px-4 py-2 text-xs font-bold text-white"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              Save New Business
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-6 text-xs text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
          Loading your organizations...
        </div>
      ) : organizations.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-600">
          No organizations found yet. Create your first business profile above to get started.
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Left: Organization Cards List */}
          <div className="space-y-2.5 lg:col-span-4">
            {organizations.map((org) => {
              const isSelected = org.id === selectedOrg?.id
              const isActive = org.id === activeOrgId
              const isDefault = org.id === defaultOrgId
              return (
                <div
                  key={org.id}
                  onClick={() => setSelectedOrgId(org.id)}
                  className={`cursor-pointer rounded-xl border p-3.5 transition ${
                    isSelected
                      ? 'border-[#031E49] bg-white ring-1 ring-[#031E49]'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#031E49] text-[#00B16A]">
                        {org.kind === 'BANKING_ENTERPRISE' ? (
                          <Landmark className="h-4 w-4" />
                        ) : (
                          <Building2 className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-[#031E49]">
                          {org.legalName}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {org.registrationNumber || org.countryOfRegistration}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-1.5 border-t border-slate-100 pt-2 text-[11px] text-slate-600">
                    <div>
                      Role: <strong className="text-[#031E49]">{org.membership?.role}</strong>
                    </div>
                    <div>
                      KYB: <strong className="text-[#031E49]">{org.verificationStatus}</strong>
                    </div>
                    <div>
                      Context: <strong className="text-[#00B16A]">{isActive ? 'Active' : 'Inactive'}</strong>
                    </div>
                    <div>
                      Default: <strong>{isDefault ? 'Yes' : 'No'}</strong>
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {!isActive && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          void handleSwitchActive(org.id)
                        }}
                        disabled={busy}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-[#031E49] hover:bg-[#F8FAFC]"
                      >
                        <Check className="h-3 w-3" /> Switch Active
                      </button>
                    )}
                    {!isDefault && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          void handleSetDefault(org.id)
                        }}
                        disabled={busy}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-[#031E49] hover:bg-[#F8FAFC]"
                      >
                        <Star className="h-3 w-3" /> Set Default
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Right: Selected Organization Details & Members */}
          {selectedOrg && (
            <div className="min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5 lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-base font-bold text-[#031E49]">{selectedOrg.legalName}</h2>
                  <p className="text-xs text-slate-500">
                    {selectedOrg.kind.replace(/_/g, ' ')} · Status: {selectedOrg.status} ·
                    Verification: {selectedOrg.verificationStatus}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('details')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      activeTab === 'details'
                        ? 'bg-[#031E49] text-white'
                        : 'border border-slate-200 text-slate-600'
                    }`}
                  >
                    Profile Details
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('members')}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      activeTab === 'members'
                        ? 'bg-[#031E49] text-white'
                        : 'border border-slate-200 text-slate-600'
                    }`}
                  >
                    <Users className="h-3.5 w-3.5" />
                    Members ({selectedOrg.memberCount ?? members.length})
                  </button>
                </div>
              </div>

              {activeTab === 'details' ? (
                <form onSubmit={handleSaveDetails} className="space-y-3.5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#061224]">
                        Legal Name
                      </label>
                      <input
                        type="text"
                        value={editLegalName}
                        onChange={(e) => setEditLegalName(e.target.value)}
                        disabled={!canEditSelected}
                        className="nex-input px-3 py-2 disabled:bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#061224]">
                        Trading Name
                      </label>
                      <input
                        type="text"
                        value={editTradingName}
                        onChange={(e) => setEditTradingName(e.target.value)}
                        disabled={!canEditSelected}
                        className="nex-input px-3 py-2 disabled:bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#061224]">
                        Industry
                      </label>
                      <select
                        value={editIndustry}
                        onChange={(e) => setEditIndustry(e.target.value)}
                        disabled={!canEditSelected}
                        className="nex-input bg-white px-3 py-2 disabled:bg-slate-50"
                      >
                        <option value="">Select industry</option>
                        {editIndustry &&
                          !(BUSINESS_INDUSTRIES as readonly string[]).includes(editIndustry) && (
                            <option value={editIndustry}>{editIndustry}</option>
                          )}
                        {BUSINESS_INDUSTRIES.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#061224]">
                        Registration Number
                      </label>
                      <input
                        type="text"
                        value={selectedOrg.registrationNumber ?? ''}
                        disabled
                        className="nex-input bg-slate-50 px-3 py-2 text-slate-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#061224]">
                        Official Email
                      </label>
                      <input
                        type="email"
                        value={editOfficialEmail}
                        onChange={(e) => setEditOfficialEmail(e.target.value)}
                        disabled={!canEditSelected}
                        className="nex-input px-3 py-2 disabled:bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#061224]">
                        Official Phone
                      </label>
                      <input
                        type="tel"
                        value={editOfficialPhone}
                        onChange={(e) => setEditOfficialPhone(e.target.value)}
                        disabled={!canEditSelected}
                        className="nex-input px-3 py-2 disabled:bg-slate-50"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-[#061224]">
                        Website
                      </label>
                      <input
                        type="url"
                        value={editWebsite}
                        onChange={(e) => setEditWebsite(e.target.value)}
                        disabled={!canEditSelected}
                        className="nex-input px-3 py-2 disabled:bg-slate-50"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-[#061224]">
                        Registered Address
                      </label>
                      <input
                        type="text"
                        value={editRegisteredAddress}
                        onChange={(e) => setEditRegisteredAddress(e.target.value)}
                        disabled={!canEditSelected}
                        className="nex-input px-3 py-2 disabled:bg-slate-50"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-[#061224]">
                        Operational Address
                      </label>
                      <input
                        type="text"
                        value={editOperationalAddress}
                        onChange={(e) => setEditOperationalAddress(e.target.value)}
                        disabled={!canEditSelected}
                        className="nex-input px-3 py-2 disabled:bg-slate-50"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-[#061224]">
                        Description
                      </label>
                      <textarea
                        rows={2}
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        disabled={!canEditSelected}
                        className="nex-input px-3 py-2 disabled:bg-slate-50"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <ImageUploadField
                        id="org-edit-logo"
                        label="Organization Logo"
                        purpose="ORGANIZATION_LOGO"
                        value={editLogoUrl}
                        onChange={setEditLogoUrl}
                        disabled={!canEditSelected}
                      />
                    </div>
                  </div>

                  {selectedOrg.enterpriseProfile && (
                    <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs">
                      <div className="font-bold text-[#031E49]">
                        Institutional & Regulatory Profile
                      </div>
                      <dl className="mt-2 grid gap-2 sm:grid-cols-2">
                        <div>
                          <dt className="text-slate-500">Institution Type</dt>
                          <dd className="font-semibold text-[#031E49]">
                            {selectedOrg.enterpriseProfile.institutionType}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-slate-500">Regulatory Authority</dt>
                          <dd className="font-semibold text-[#031E49]">
                            {selectedOrg.enterpriseProfile.regulatoryAuthority || '—'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-slate-500">Compliance Contact</dt>
                          <dd className="font-semibold text-[#031E49]">
                            {selectedOrg.enterpriseProfile.complianceContactName} (
                            {selectedOrg.enterpriseProfile.complianceContactEmail})
                          </dd>
                        </div>
                        <div>
                          <dt className="text-slate-500">Technical Contact</dt>
                          <dd className="font-semibold text-[#031E49]">
                            {selectedOrg.enterpriseProfile.technicalContactName} (
                            {selectedOrg.enterpriseProfile.technicalContactEmail})
                          </dd>
                        </div>
                      </dl>
                    </div>
                  )}

                  {selectedOrg.reviewNotes && (
                    <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3 text-xs text-slate-700">
                      <strong className="text-[#031E49]">Compliance Review Note:</strong>{' '}
                      {selectedOrg.reviewNotes}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    {selectedOrg.membership?.role === 'OWNER' ? (
                      <button
                        type="button"
                        onClick={() => void handleArchive(selectedOrg.id, selectedOrg.legalName)}
                        disabled={busy}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                      >
                        <Archive className="h-3.5 w-3.5" />
                        Archive Organization
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-500">
                        Your role ({selectedOrg.membership?.role}) has{' '}
                        {canEditSelected ? 'edit access' : 'read-only access'}.
                      </span>
                    )}

                    {canEditSelected && (
                      <button
                        type="submit"
                        disabled={busy}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#031E49] px-4 py-2 text-xs font-bold text-white"
                      >
                        {busy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Save className="h-3.5 w-3.5" />
                        )}
                        Save Organization Changes
                      </button>
                    )}
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  {canManageMembers && (
                    <form
                      onSubmit={handleAddMember}
                      className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3 sm:flex-row"
                    >
                      <input
                        type="email"
                        required
                        placeholder="Registered user email address"
                        value={newMemberEmail}
                        onChange={(e) => setNewMemberEmail(e.target.value)}
                        className="nex-input flex-1 px-3 py-2"
                      />
                      <select
                        value={newMemberRole}
                        onChange={(e) => setNewMemberRole(e.target.value as OrganizationRole)}
                        className="nex-input w-full px-3 py-2 sm:w-36"
                      >
                        {canManageRoles && <option value="OWNER">Owner</option>}
                        <option value="ADMIN">Administrator</option>
                        <option value="DEVELOPER">Developer</option>
                        <option value="VIEWER">Viewer</option>
                      </select>
                      <button
                        type="submit"
                        disabled={busy}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#031E49] px-3.5 py-2 text-xs font-bold text-white"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        Add Member
                      </button>
                    </form>
                  )}

                  {membersLoading ? (
                    <div className="flex items-center gap-2 py-4 text-xs text-slate-500">
                      <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
                      Loading organization members...
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                            <th className="py-2 pr-3 font-semibold">Member</th>
                            <th className="py-2 pr-3 font-semibold">Role</th>
                            <th className="py-2 pr-3 font-semibold">Joined</th>
                            <th className="py-2 text-right font-semibold">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {members.map((m) => (
                            <tr key={m.id}>
                              <td className="py-2.5 pr-3">
                                <div className="font-semibold text-[#031E49]">{m.user.fullName}</div>
                                <div className="text-[11px] text-slate-500">{m.user.email}</div>
                              </td>
                              <td className="py-2.5 pr-3">
                                {canManageRoles ? (
                                  <select
                                    value={m.role}
                                    onChange={(e) =>
                                      void handleRoleChange(m.id, e.target.value as OrganizationRole)
                                    }
                                    disabled={busy}
                                    className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-[#031E49]"
                                  >
                                    <option value="OWNER">OWNER</option>
                                    <option value="ADMIN">ADMIN</option>
                                    <option value="DEVELOPER">DEVELOPER</option>
                                    <option value="VIEWER">VIEWER</option>
                                  </select>
                                ) : (
                                  <span className="font-semibold text-[#031E49]">{m.role}</span>
                                )}
                              </td>
                              <td className="py-2.5 pr-3 text-slate-500">
                                {new Date(m.joinedAt).toLocaleDateString()}
                              </td>
                              <td className="py-2.5 text-right">
                                {canManageMembers && m.user.id !== user?.id && (
                                  <button
                                    type="button"
                                    onClick={() => void handleRemoveMember(m.id)}
                                    disabled={busy}
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" /> Remove
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </CustomerShell>
  )
}

export default function OrganizationsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[#F8FAFC]">
          <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
        </div>
      }
    >
      <OrganizationsContent />
    </Suspense>
  )
}
