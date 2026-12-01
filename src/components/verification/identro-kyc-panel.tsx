'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Fingerprint, Home, ShieldCheck } from 'lucide-react'
import { NexButton, NexCard, NexTable } from '@/components/ui/design-system'
import { useToast } from '@/context/toast-context'
import { ApiClientError, verificationsApi } from '@/lib/api'
import { NIGERIAN_STATES } from '@/lib/nigerian-states'
import type { IdentityVerificationCheckItem } from '@/lib/types'

const NIGERIA_DISCO_CODES = [
  'ABUJA',
  'EKO',
  'IKEJA',
  'IBADAN',
  'ENUGU',
  'PH',
  'JOS',
  'KADUNA',
  'KANO',
  'YOLA',
  'LAGOS',
  'FCT',
]

interface IdentroKycPanelProps {
  subjectRole: 'INDIVIDUAL' | 'DIRECTOR' | 'AUTHORIZED_REP'
  organizationId?: string | null
  defaultSubjectName?: string
  title?: string
  subtitle?: string
  onCompleted?: () => void
}

export function IdentroKycPanel({
  subjectRole,
  organizationId = null,
  defaultSubjectName = '',
  title = 'Identity Verification (NIN, BVN & Address)',
  subtitle = 'Live server-side identity and address verification powered by NexCheck.',
  onCompleted,
}: IdentroKycPanelProps) {
  const toast = useToast()
  const [activeTab, setActiveTab] = useState<'NIN' | 'BVN' | 'ADDRESS'>('NIN')
  const [addressMode, setAddressMode] = useState<'LIVE_METER' | 'MANUAL_FIELD'>('LIVE_METER')

  const [checks, setChecks] = useState<IdentityVerificationCheckItem[]>([])
  const [loadingChecks, setLoadingChecks] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  // Shared subject fields
  const [subjectName, setSubjectName] = useState(defaultSubjectName)
  const [consentCaptured, setConsentCaptured] = useState(true)

  // NIN / BVN
  const [nin, setNin] = useState('')
  const [bvn, setBvn] = useState('')

  // Live meter address
  const [discoCode, setDiscoCode] = useState('ABUJA')
  const [meterNumber, setMeterNumber] = useState('')
  const [meterAddress, setMeterAddress] = useState('')

  // Manual field address
  const [houseNumber, setHouseNumber] = useState('')
  const [streetName, setStreetName] = useState('')
  const [landmark, setLandmark] = useState('')
  const [area, setArea] = useState('')
  const [city, setCity] = useState('')
  const [lga, setLga] = useState('')
  const [stateRegion, setStateRegion] = useState('')

  useEffect(() => {
    if (defaultSubjectName && !subjectName) {
      setSubjectName(defaultSubjectName)
    }
  }, [defaultSubjectName, subjectName])

  const loadChecks = useCallback(async () => {
    setLoadingChecks(true)
    try {
      const list = await verificationsApi.listChecks(organizationId)
      setChecks(list)
    } catch {
      // Quietly handle initial list load
    } finally {
      setLoadingChecks(false)
    }
  }, [organizationId])

  useEffect(() => {
    void loadChecks()
  }, [loadChecks])

  async function handleSubmitNin(e: FormEvent) {
    e.preventDefault()
    if (!consentCaptured) {
      toast.error('Please confirm explicit identity verification consent before proceeding.')
      return
    }
    setSubmitting(true)
    try {
      const res = await verificationsApi.verifyNin({
        nin: nin.trim(),
        subjectRole,
        subjectName: subjectName.trim() || undefined,
        organizationId,
        consentCaptured: true,
      })
      setNin('')
      await loadChecks()
      onCompleted?.()
      toast.success(
        `NIN verified (${res.maskedIdentifier}) · Ref ${res.providerReference ?? res.id.slice(0, 8)}`,
        'NIN Verified'
      )
    } catch (err) {
      await loadChecks()
      toast.error(err instanceof ApiClientError ? err.message : 'NIN verification failed.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleSubmitBvn(e: FormEvent) {
    e.preventDefault()
    if (!consentCaptured) {
      toast.error('Please confirm explicit identity verification consent before proceeding.')
      return
    }
    setSubmitting(true)
    try {
      const res = await verificationsApi.verifyBvn({
        bvn: bvn.trim(),
        subjectRole,
        subjectName: subjectName.trim() || undefined,
        organizationId,
        consentCaptured: true,
      })
      setBvn('')
      await loadChecks()
      onCompleted?.()
      toast.success(
        `BVN verified (${res.maskedIdentifier}) · Ref ${res.providerReference ?? res.id.slice(0, 8)}`,
        'BVN Verified'
      )
    } catch (err) {
      await loadChecks()
      toast.error(err instanceof ApiClientError ? err.message : 'BVN verification failed.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleSubmitAddress(e: FormEvent) {
    e.preventDefault()
    if (!consentCaptured) {
      toast.error('Please confirm explicit address verification consent before proceeding.')
      return
    }
    setSubmitting(true)
    try {
      if (addressMode === 'LIVE_METER') {
        const res = await verificationsApi.verifyAddress({
          mode: 'LIVE_METER',
          discoCode,
          meterNumber: meterNumber.trim(),
          address: meterAddress.trim(),
          subjectRole,
          subjectName: subjectName.trim() || undefined,
          organizationId,
          consentCaptured: true,
        })
        await loadChecks()
        onCompleted?.()
        if (res.status === 'VERIFIED') {
          toast.success('Instant meter address lookup matched and verified.', 'Address Verified')
        } else {
          toast.warning('Address did not match the electricity meter record.', 'Address Mismatch')
        }
      } else {
        await verificationsApi.verifyAddress({
          mode: 'MANUAL_FIELD',
          serviceType:
            subjectRole === 'INDIVIDUAL'
              ? 'ADDRESS_RESIDENTIAL_VERIFICATION'
              : 'ADDRESS_BUSINESS_VERIFICATION',
          houseNumber: houseNumber.trim(),
          streetName: streetName.trim(),
          landmark: landmark.trim() || undefined,
          area: area.trim(),
          city: city.trim(),
          lga: lga.trim(),
          state: stateRegion.trim(),
          country: 'Nigeria',
          subjectRole,
          subjectName: subjectName.trim() || undefined,
          organizationId,
          consentCaptured: true,
        })
        await loadChecks()
        onCompleted?.()
        toast.success('Field address verification request submitted successfully.', 'Request Submitted')
      }
    } catch (err) {
      await loadChecks()
      toast.error(err instanceof ApiClientError ? err.message : 'Address verification failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-4">
      <NexCard
        title={title}
        subtitle={subtitle}
        action={
          <div className="inline-flex rounded-lg border border-slate-200 bg-[#F3F5F9] p-0.5 text-[11px] font-semibold">
            {(
              [
                { id: 'NIN', label: 'NIN', icon: Fingerprint },
                { id: 'BVN', label: 'BVN', icon: ShieldCheck },
                { id: 'ADDRESS', label: 'Address', icon: Home },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
                    activeTab === tab.id
                      ? 'bg-[#031E49] text-white'
                      : 'text-slate-600 hover:text-[#031E49]'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  {tab.label}
                </button>
              )
            })}
          </div>
        }
      >
        <div className="mb-3.5 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#031E49]">
              {subjectRole === 'INDIVIDUAL' ? 'Your Full Legal Name' : 'Director / Representative Full Name'}
            </label>
            <input
              type="text"
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              placeholder={
                subjectRole === 'INDIVIDUAL'
                  ? 'e.g. Adaeze Okafor'
                  : 'e.g. Suleiman Garo (Managing Director)'
              }
              className="nex-input px-3 py-2"
            />
          </div>
          <div className="flex items-end">
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={consentCaptured}
                onChange={(e) => setConsentCaptured(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#00B16A]"
              />
              Subject consent captured for identity verification
            </label>
          </div>
        </div>

        {activeTab === 'NIN' && (
          <form onSubmit={handleSubmitNin} className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#031E49]">
                11-Digit National Identification Number (NIN)
              </label>
              <input
                required
                inputMode="numeric"
                pattern="\d{11}"
                maxLength={11}
                value={nin}
                onChange={(e) => setNin(e.target.value.replace(/\D/g, ''))}
                placeholder="12345678901"
                className="nex-input px-3 py-2 font-mono"
              />
            </div>
            <div className="flex items-end">
              <NexButton type="submit" variant="primary" loading={submitting} className="w-full">
                Verify NIN
              </NexButton>
            </div>
          </form>
        )}

        {activeTab === 'BVN' && (
          <form onSubmit={handleSubmitBvn} className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#031E49]">
                11-Digit Bank Verification Number (BVN)
              </label>
              <input
                required
                inputMode="numeric"
                pattern="\d{11}"
                maxLength={11}
                value={bvn}
                onChange={(e) => setBvn(e.target.value.replace(/\D/g, ''))}
                placeholder="22123456789"
                className="nex-input px-3 py-2 font-mono"
              />
            </div>
            <div className="flex items-end">
              <NexButton type="submit" variant="primary" loading={submitting} className="w-full">
                Verify BVN
              </NexButton>
            </div>
          </form>
        )}

        {activeTab === 'ADDRESS' && (
          <form onSubmit={handleSubmitAddress} className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <NexButton
                type="button"
                size="sm"
                variant={addressMode === 'LIVE_METER' ? 'primary' : 'secondary'}
                onClick={() => setAddressMode('LIVE_METER')}
              >
                Instant Meter Lookup
              </NexButton>
              <NexButton
                type="button"
                size="sm"
                variant={addressMode === 'MANUAL_FIELD' ? 'primary' : 'secondary'}
                onClick={() => setAddressMode('MANUAL_FIELD')}
              >
                Field Address Verification
              </NexButton>
            </div>

            {addressMode === 'LIVE_METER' ? (
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#031E49]">
                    Electricity DisCo
                  </label>
                  <select
                    value={discoCode}
                    onChange={(e) => setDiscoCode(e.target.value)}
                    className="nex-input px-3 py-2"
                  >
                    {NIGERIA_DISCO_CODES.map((code) => (
                      <option key={code} value={code}>
                        {code}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#031E49]">
                    Electricity Meter Number
                  </label>
                  <input
                    required
                    value={meterNumber}
                    onChange={(e) => setMeterNumber(e.target.value)}
                    placeholder="45701150570"
                    className="nex-input px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#031E49]">
                    Residential / Office Address
                  </label>
                  <input
                    required
                    value={meterAddress}
                    onChange={(e) => setMeterAddress(e.target.value)}
                    placeholder="Plot 631, Jodhis Avenue, Dawaki"
                    className="nex-input px-3 py-2"
                  />
                </div>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#031E49]">House No.</label>
                  <input
                    required
                    value={houseNumber}
                    onChange={(e) => setHouseNumber(e.target.value)}
                    placeholder="12"
                    className="nex-input px-3 py-2"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-[#031E49]">Street Name</label>
                  <input
                    required
                    value={streetName}
                    onChange={(e) => setStreetName(e.target.value)}
                    placeholder="Adetokunbo Ademola Crescent"
                    className="nex-input px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#031E49]">Area / District</label>
                  <input
                    required
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder="Wuse 2"
                    className="nex-input px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#031E49]">City</label>
                  <input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Abuja"
                    className="nex-input px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#031E49]">LGA</label>
                  <input
                    required
                    value={lga}
                    onChange={(e) => setLga(e.target.value)}
                    placeholder="Municipal Area Council"
                    className="nex-input px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#031E49]">State</label>
                  <select
                    required
                    value={stateRegion}
                    onChange={(e) => setStateRegion(e.target.value)}
                    className="nex-input bg-white px-3 py-2"
                  >
                    <option value="">Select state</option>
                    {NIGERIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-[#031E49]">
                    Nearest Landmark (Optional)
                  </label>
                  <input
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    placeholder="Near Zenith Bank"
                    className="nex-input px-3 py-2"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end">
              <NexButton type="submit" variant="primary" loading={submitting}>
                {addressMode === 'LIVE_METER'
                  ? 'Verify Meter Address'
                  : 'Submit Field Address Check'}
              </NexButton>
            </div>
          </form>
        )}
      </NexCard>

      <NexTable
        headers={[
          { label: 'Subject' },
          { label: 'Check Type' },
          { label: 'Identifier' },
          { label: 'Status' },
          { label: 'Reference' },
          { label: 'Date', align: 'right' },
        ]}
        loading={loadingChecks}
        loadingText="Loading verification history..."
        isEmpty={checks.length === 0}
        emptyTitle="No identity checks recorded yet"
        emptyDescription="Run NIN, BVN, or Address verification above to record auditable results."
      >
        {checks.map((c) => (
          <tr key={c.id} className="hover:bg-[#F8FAFC]">
            <td className="px-4 py-2.5">
              <div className="font-semibold text-[#031E49]">{c.subjectName}</div>
              <div className="text-[11px] text-slate-500">{c.subjectRole}</div>
            </td>
            <td className="px-4 py-2.5 font-medium text-[#031E49]">
              {c.checkType.replace(/_/g, ' ')}
            </td>
            <td className="px-4 py-2.5 font-mono text-slate-600">{c.maskedIdentifier}</td>
            <td
              className={`px-4 py-2.5 font-bold ${
                c.status === 'VERIFIED'
                  ? 'text-[#00B16A]'
                  : c.status === 'FAILED'
                    ? 'text-red-600'
                    : 'text-[#0B5ED7]'
              }`}
            >
              {c.status}
            </td>
            <td className="px-4 py-2.5 text-slate-600">
              {c.providerReference || c.failureReason || '—'}
            </td>
            <td className="px-4 py-2.5 text-right text-slate-500">
              {new Date(c.createdAt).toLocaleDateString()}
            </td>
          </tr>
        ))}
      </NexTable>
    </div>
  )
}
