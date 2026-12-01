'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Loader2,
  Plus,
  Save,
} from 'lucide-react'
import { OnboardingShell } from '@/components/onboarding/onboarding-shell'
import { DocumentUploadField } from '@/components/ui/document-upload-field'
import { ImageUploadField } from '@/components/ui/image-upload-field'
import { NexCheckWalletCard } from '@/components/wallet/nexcheck-wallet-card'
import { useAuth } from '@/context/auth-context'
import { useToast } from '@/context/toast-context'
import { ApiClientError, onboardingApi, organizationsApi } from '@/lib/api'
import { BUSINESS_INDUSTRIES } from '@/lib/industries'
import { NIGERIAN_STATES } from '@/lib/nigerian-states'
import type {
  CustomerWalletData,
  ProofOfAddressType,
  UploadedOnboardingDocumentRef,
} from '@/lib/types'

const STEPS = [
  { number: 1, label: 'Welcome' },
  { number: 2, label: 'Business Info' },
  { number: 3, label: 'Contact & Address' },
  { number: 4, label: 'Representative' },
  { number: 5, label: 'Documents (KYB)' },
  { number: 6, label: 'Review' },
  { number: 7, label: 'Complete' },
]

export default function BusinessOnboardingPage() {
  const router = useRouter()
  const { user, isLoading, restoreSession } = useAuth()
  const toast = useToast()

  const [step, setStep] = useState(1)
  const [completedSteps, setCompletedSteps] = useState<number[]>([])
  const [initializing, setInitializing] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedNotice, setSavedNotice] = useState<string | null>(null)
  const [createdBusinessName, setCreatedBusinessName] = useState<string | null>(null)
  const [provisionedWallet, setProvisionedWallet] = useState<CustomerWalletData | null>(null)

  useEffect(() => {
    if (error) {
      toast.error(error)
      setError(null)
    }
  }, [error, toast])

  useEffect(() => {
    if (savedNotice) {
      toast.success(savedNotice)
      setSavedNotice(null)
    }
  }, [savedNotice, toast])

  // Step 2: Business information
  const [legalName, setLegalName] = useState('')
  const [tradingName, setTradingName] = useState('')
  const [businessType, setBusinessType] = useState('Limited Liability Company')
  const [industry, setIndustry] = useState('')
  const [countryOfRegistration, setCountryOfRegistration] = useState('Nigeria')
  const [registrationNumber, setRegistrationNumber] = useState('')
  const [tinNumber, setTinNumber] = useState('')
  const [logoUrl, setLogoUrl] = useState('')
  const [description, setDescription] = useState('')

  // Step 3: Business contact & address
  const [officialEmail, setOfficialEmail] = useState('')
  const [officialPhone, setOfficialPhone] = useState('')
  const [website, setWebsite] = useState('')
  const [stateRegion, setStateRegion] = useState('')
  const [registeredAddress, setRegisteredAddress] = useState('')
  const [operationalAddress, setOperationalAddress] = useState('')
  const [proofOfAddressType, setProofOfAddressType] = useState<ProofOfAddressType>('UTILITY_BILL')
  const [proofOfAddressDoc, setProofOfAddressDoc] = useState<UploadedOnboardingDocumentRef | null>(null)
  const [proofOfAddressMeterNumber, setProofOfAddressMeterNumber] = useState('')

  // Step 4: Authorized representative
  const [repFullName, setRepFullName] = useState('')
  const [repTitle, setRepTitle] = useState('')
  const [repEmail, setRepEmail] = useState('')
  const [repPhone, setRepPhone] = useState('')

  // Step 5: Registered Corporate Documents (KYB)
  const [cacCertificateDoc, setCacCertificateDoc] = useState<UploadedOnboardingDocumentRef | null>(null)
  const [memartDoc, setMemartDoc] = useState<UploadedOnboardingDocumentRef | null>(null)
  const [statusReportDoc, setStatusReportDoc] = useState<UploadedOnboardingDocumentRef | null>(null)
  const [tinCertificateDoc, setTinCertificateDoc] = useState<UploadedOnboardingDocumentRef | null>(null)
  const [boardResolutionDoc, setBoardResolutionDoc] = useState<UploadedOnboardingDocumentRef | null>(null)

  useEffect(() => {
    if (isLoading) return
    if (!user) {
      router.replace('/login')
      return
    }
    if (user.isInternalAdmin) {
      router.replace('/admin')
      return
    }
    if (!user.accountType) {
      router.replace('/onboarding')
      return
    }
    if (user.accountType !== 'BUSINESS_CORPORATE') {
      router.replace(user.onboardingRoute)
      return
    }

    let cancelled = false
    onboardingApi
      .getProgress()
      .then((progress) => {
        if (cancelled) return
        const d = progress.draftData ?? {}
        setLegalName((d.legalName as string) || user.organizationName || '')
        setTradingName((d.tradingName as string) || '')
        setBusinessType((d.businessType as string) || 'Limited Liability Company')
        setIndustry((d.industry as string) || '')
        setCountryOfRegistration((d.countryOfRegistration as string) || 'Nigeria')
        setRegistrationNumber((d.registrationNumber as string) || '')
        setTinNumber((d.tinNumber as string) || '')
        setLogoUrl((d.logoUrl as string) || '')
        setDescription((d.description as string) || '')
        setOfficialEmail((d.officialEmail as string) || user.email)
        setOfficialPhone((d.officialPhone as string) || user.phoneNumber)
        setWebsite((d.website as string) || '')
        setStateRegion((d.state as string) || '')
        setRegisteredAddress((d.registeredAddress as string) || '')
        setOperationalAddress((d.operationalAddress as string) || '')
        setProofOfAddressType(((d.proofOfAddressType as ProofOfAddressType) || 'UTILITY_BILL'))
        setProofOfAddressDoc((d.proofOfAddressDoc as UploadedOnboardingDocumentRef | null) || null)
        setProofOfAddressMeterNumber((d.proofOfAddressMeterNumber as string) || '')
        setRepFullName((d.repFullName as string) || user.fullName)
        setRepTitle((d.repTitle as string) || 'Authorized Director')
        setRepEmail((d.repEmail as string) || user.email)
        setRepPhone((d.repPhone as string) || user.phoneNumber)
        setCacCertificateDoc((d.cacCertificateDoc as UploadedOnboardingDocumentRef | null) || null)
        setMemartDoc((d.memartDoc as UploadedOnboardingDocumentRef | null) || null)
        setStatusReportDoc((d.statusReportDoc as UploadedOnboardingDocumentRef | null) || null)
        setTinCertificateDoc((d.tinCertificateDoc as UploadedOnboardingDocumentRef | null) || null)
        setBoardResolutionDoc((d.boardResolutionDoc as UploadedOnboardingDocumentRef | null) || null)
        setStep(
          progress.onboardingStatus === 'COMPLETED' ? 7 : Math.min(progress.currentStep || 1, 7)
        )
        setCompletedSteps(progress.completedSteps || [])
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiClientError ? err.message : 'Unable to load onboarding state.')
        }
      })
      .finally(() => {
        if (!cancelled) setInitializing(false)
      })

    return () => {
      cancelled = true
    }
  }, [isLoading, user, router])

  function getDraft() {
    return {
      legalName,
      tradingName,
      businessType,
      industry,
      countryOfRegistration,
      registrationNumber,
      tinNumber,
      logoUrl,
      description,
      officialEmail,
      officialPhone,
      website,
      state: stateRegion,
      registeredAddress,
      operationalAddress,
      proofOfAddressType,
      proofOfAddressDoc,
      proofOfAddressMeterNumber,
      repFullName,
      repTitle,
      repEmail,
      repPhone,
      cacCertificateDoc,
      memartDoc,
      statusReportDoc,
      tinCertificateDoc,
      boardResolutionDoc,
    }
  }

  function validateStep(current: number): string | null {
    if (current === 2) {
      if (legalName.trim().length < 2) return 'Enter your registered business name.'
      if (businessType.trim().length < 2) return 'Select your business type.'
      if (industry.trim().length < 2) return 'Select your business industry.'
      if (countryOfRegistration.trim().length < 2) return 'Enter country of registration.'
      if (registrationNumber.trim().length < 2)
        return 'Enter your business registration number (e.g. RC/BN).'
      if (!/^\d{8,14}$/.test(tinNumber.trim()))
        return 'Enter a valid Tax Identification Number (TIN) containing 8 to 14 digits only.'
    }
    if (current === 3) {
      if (!officialEmail.includes('@')) return 'Enter a valid business email address.'
      if (officialPhone.trim().length < 7) return 'Enter a valid business phone number.'
      if (stateRegion.trim().length < 2) return 'Select your business state.'
      if (registeredAddress.trim().length < 5) return 'Enter the business registered address.'
      if (proofOfAddressType === 'METER_NUMBER') {
        if (proofOfAddressMeterNumber.trim().length < 6)
          return 'Enter your valid electricity meter number as proof of address.'
      } else if (!proofOfAddressDoc) {
        return `Upload your ${proofOfAddressType === 'BANK_STATEMENT' ? 'corporate bank statement' : 'utility bill'} as proof of address.`
      }
    }
    if (current === 4) {
      if (repFullName.trim().length < 2) return 'Enter the authorized representative full name.'
      if (repTitle.trim().length < 2) return 'Enter the representative title/role.'
      if (!repEmail.includes('@')) return 'Enter a valid representative email.'
      if (repPhone.trim().length < 7) return 'Enter a valid representative phone number.'
    }
    if (current === 5) {
      if (!cacCertificateDoc) return 'Upload your Certificate of Incorporation (CAC Certificate).'
      if (!memartDoc) return 'Upload your Memorandum & Articles of Association (MEMART).'
      if (!statusReportDoc) return 'Upload your CAC Status Report (Form CAC 1.1).'
    }
    return null
  }

  async function saveDraft(nextStep: number, showNotice = false) {
    setSaving(true)
    setError(null)
    setSavedNotice(null)
    try {
      const nextCompleted = Array.from(new Set([...completedSteps, step]))
      await onboardingApi.saveProgress({
        currentStep: nextStep,
        completedSteps: nextCompleted,
        draftData: getDraft(),
      })
      setCompletedSteps(nextCompleted)
      setStep(nextStep)
      if (showNotice) {
        setSavedNotice('Business onboarding draft saved.')
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to save progress.')
    } finally {
      setSaving(false)
    }
  }

  async function handleNext() {
    const err = validateStep(step)
    if (err) {
      setError(err)
      return
    }
    await saveDraft(Math.min(step + 1, 6))
  }

  async function handleSaveBusinessAndComplete() {
    for (const s of [2, 3, 4, 5]) {
      const validationErr = validateStep(s)
      if (validationErr) {
        setError(validationErr)
        setStep(s)
        return
      }
    }

    setSaving(true)
    setError(null)
    try {
      const uploadedDocuments: UploadedOnboardingDocumentRef[] = []
      if (cacCertificateDoc) {
        uploadedDocuments.push({
          ...cacCertificateDoc,
          documentType: 'CAC_CERTIFICATE',
          documentTitle: 'Certificate of Incorporation (CAC)',
          documentNumber: registrationNumber.trim(),
        })
      }
      if (memartDoc) {
        uploadedDocuments.push({
          ...memartDoc,
          documentType: 'MEMART',
          documentTitle: 'Memorandum & Articles of Association (MEMART)',
        })
      }
      if (statusReportDoc) {
        uploadedDocuments.push({
          ...statusReportDoc,
          documentType: 'CAC_STATUS_REPORT',
          documentTitle: 'CAC Status Report',
        })
      }
      if (tinCertificateDoc) {
        uploadedDocuments.push({
          ...tinCertificateDoc,
          documentType: 'TIN_CERTIFICATE',
          documentTitle: 'Tax Identification Number (TIN) Certificate',
          documentNumber: tinNumber.trim(),
        })
      }
      if (boardResolutionDoc) {
        uploadedDocuments.push({
          ...boardResolutionDoc,
          documentType: 'BOARD_RESOLUTION',
          documentTitle: 'Board Resolution',
        })
      }
      if (proofOfAddressType !== 'METER_NUMBER' && proofOfAddressDoc) {
        uploadedDocuments.push({
          ...proofOfAddressDoc,
          documentType: proofOfAddressType === 'BANK_STATEMENT' ? 'BANK_STATEMENT' : 'UTILITY_BILL',
          documentTitle:
            proofOfAddressType === 'BANK_STATEMENT'
              ? 'Proof of Address (Corporate Bank Statement)'
              : 'Proof of Address (Utility Bill)',
        })
      }

      const created = await organizationsApi.create({
        kind: 'BUSINESS_CORPORATE',
        legalName: legalName.trim(),
        tradingName: tradingName.trim() || null,
        businessType: businessType.trim(),
        industry: industry.trim(),
        countryOfRegistration: countryOfRegistration.trim(),
        state: stateRegion.trim(),
        registrationNumber: registrationNumber.trim(),
        tinNumber: tinNumber.trim(),
        officialEmail: officialEmail.trim(),
        officialPhone: officialPhone.trim(),
        website: website.trim() || null,
        registeredAddress: registeredAddress.trim(),
        operationalAddress: operationalAddress.trim() || null,
        proofOfAddressType,
        proofOfAddressUrl:
          proofOfAddressType === 'METER_NUMBER' ? null : (proofOfAddressDoc?.fileUrl ?? null),
        proofOfAddressMeterNumber:
          proofOfAddressType === 'METER_NUMBER' ? proofOfAddressMeterNumber.trim() : null,
        logoUrl: logoUrl.trim() || null,
        description: description.trim() || null,
        authorizedRepresentative: {
          fullName: repFullName.trim(),
          title: repTitle.trim(),
          email: repEmail.trim(),
          phone: repPhone.trim(),
        },
        kybDocumentsMetadata: uploadedDocuments.map((d) => ({
          documentType: d.documentType,
          referenceNumber: d.documentNumber ?? null,
          prepared: true,
        })),
        uploadedDocuments,
        submitForReview: true,
      })

      setCreatedBusinessName(created.legalName)
      const completion = await onboardingApi.complete()
      setProvisionedWallet(completion.wallet ?? null)
      await restoreSession()
      setCompletedSteps([1, 2, 3, 4, 5, 6, 7])
      setStep(7)
      toast.success('Business onboarding submitted and wallet initialized.')
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to save business profile.')
    } finally {
      setSaving(false)
    }
  }

  if (isLoading || initializing || !user) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#F8FAFC]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#031E49]">
          <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
          Loading business onboarding...
        </div>
      </div>
    )
  }

  const uploadedDocsCount = [
    cacCertificateDoc,
    memartDoc,
    statusReportDoc,
    tinCertificateDoc,
    boardResolutionDoc,
    proofOfAddressType !== 'METER_NUMBER' ? proofOfAddressDoc : null,
  ].filter(Boolean).length

  return (
    <OnboardingShell
      title="Business / Corporate Onboarding"
      subtitle="Register your primary business profile, upload corporate KYB documents, and activate your NexCheck workspace."
      steps={STEPS}
      currentStep={step}
      completedSteps={completedSteps}
    >
      {step === 1 && (
        <div className="space-y-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#031E49] text-[#00B16A]">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#031E49]">
              Welcome to NexCheck Business Onboarding
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Set up your first corporate profile under <strong>{user.email}</strong>. Once
              completed, your NexCheck Wallet is automatically provisioned and your corporate KYB
              documents are queued for compliance review to unlock Live API keys.
            </p>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
              <div className="text-xs font-bold text-[#031E49]">Business Identity & TIN</div>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Legal name, RC/BN number, numeric TIN, industry, and state.
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
              <div className="text-xs font-bold text-[#031E49]">Proof of Address & Rep</div>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Utility bill, bank statement, or meter number plus authorized director details.
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
              <div className="text-xs font-bold text-[#031E49]">Registered KYB Filings</div>
              <p className="mt-0.5 text-[11px] text-slate-500">
                CAC Certificate, MEMART, and CAC Status Report for admin compliance approval.
              </p>
            </div>
          </div>
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => void handleNext()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#031E49] px-4 py-2 text-xs font-bold text-white"
            >
              Start Business Onboarding
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#031E49]">Business Information</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Enter your registered entity details as recorded with the Corporate Affairs Commission.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="biz-legal" className="mb-1 block text-xs font-semibold text-[#061224]">
                Business Legal Name <span className="text-red-500">*</span>
              </label>
              <input
                id="biz-legal"
                type="text"
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
                placeholder="e.g. PayBridge Fintech Ltd"
                className="nex-input px-3 py-2"
              />
            </div>
            <div>
              <label htmlFor="biz-trading" className="mb-1 block text-xs font-semibold text-[#061224]">
                Trading Name
              </label>
              <input
                id="biz-trading"
                type="text"
                value={tradingName}
                onChange={(e) => setTradingName(e.target.value)}
                placeholder="Optional DBA / brand name"
                className="nex-input px-3 py-2"
              />
            </div>
            <div>
              <label htmlFor="biz-type" className="mb-1 block text-xs font-semibold text-[#061224]">
                Business Type <span className="text-red-500">*</span>
              </label>
              <select
                id="biz-type"
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
                className="nex-input bg-white px-3 py-2"
              >
                <option value="Limited Liability Company">Limited Liability Company</option>
                <option value="Public Limited Company">Public Limited Company</option>
                <option value="Sole Proprietorship">Sole Proprietorship / Business Name</option>
                <option value="Partnership">Partnership</option>
                <option value="Non-Profit / NGO">Non-Profit / Incorporated Trustee</option>
              </select>
            </div>
            <div>
              <label htmlFor="biz-industry" className="mb-1 block text-xs font-semibold text-[#061224]">
                Industry <span className="text-red-500">*</span>
              </label>
              <select
                id="biz-industry"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="nex-input bg-white px-3 py-2"
              >
                <option value="">Select your industry</option>
                {industry &&
                  !(BUSINESS_INDUSTRIES as readonly string[]).includes(industry) && (
                    <option value={industry}>{industry}</option>
                  )}
                {BUSINESS_INDUSTRIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="biz-country" className="mb-1 block text-xs font-semibold text-[#061224]">
                Country of Registration <span className="text-red-500">*</span>
              </label>
              <input
                id="biz-country"
                type="text"
                value={countryOfRegistration}
                onChange={(e) => setCountryOfRegistration(e.target.value)}
                className="nex-input px-3 py-2"
              />
            </div>
            <div>
              <label htmlFor="biz-reg" className="mb-1 block text-xs font-semibold text-[#061224]">
                Registration Number (RC / BN) <span className="text-red-500">*</span>
              </label>
              <input
                id="biz-reg"
                type="text"
                value={registrationNumber}
                onChange={(e) => setRegistrationNumber(e.target.value)}
                placeholder="e.g. RC-1928374"
                className="nex-input px-3 py-2"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="biz-tin" className="mb-1 block text-xs font-semibold text-[#061224]">
                Tax Identification Number (TIN — Digits Only) <span className="text-red-500">*</span>
              </label>
              <input
                id="biz-tin"
                type="text"
                inputMode="numeric"
                maxLength={14}
                value={tinNumber}
                onChange={(e) => setTinNumber(e.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 21456789001 (8 to 14 digits)"
                className="nex-input px-3 py-2 font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <ImageUploadField
                id="biz-logo"
                label="Business Logo"
                purpose="ORGANIZATION_LOGO"
                value={logoUrl}
                onChange={setLogoUrl}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="biz-desc" className="mb-1 block text-xs font-semibold text-[#061224]">
                Business Description
              </label>
              <textarea
                id="biz-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief overview of your products and operations"
                className="nex-input px-3 py-2"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#031E49]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void saveDraft(2, true)}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#031E49]"
              >
                <Save className="h-3.5 w-3.5" /> Save Draft
              </button>
              <button
                type="button"
                onClick={() => void handleNext()}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#031E49] px-4 py-2 text-xs font-bold text-white"
              >
                Save & Continue <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#031E49]">
              Business Contact, State & Proof of Address
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Provide official contact details, Nigerian state of operation, and proof of address.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="biz-email" className="mb-1 block text-xs font-semibold text-[#061224]">
                Business Email <span className="text-red-500">*</span>
              </label>
              <input
                id="biz-email"
                type="email"
                value={officialEmail}
                onChange={(e) => setOfficialEmail(e.target.value)}
                className="nex-input px-3 py-2"
              />
            </div>
            <div>
              <label htmlFor="biz-phone" className="mb-1 block text-xs font-semibold text-[#061224]">
                Business Phone <span className="text-red-500">*</span>
              </label>
              <input
                id="biz-phone"
                type="tel"
                value={officialPhone}
                onChange={(e) => setOfficialPhone(e.target.value)}
                className="nex-input px-3 py-2"
              />
            </div>
            <div>
              <label htmlFor="biz-state" className="mb-1 block text-xs font-semibold text-[#061224]">
                State <span className="text-red-500">*</span>
              </label>
              <select
                id="biz-state"
                value={stateRegion}
                onChange={(e) => setStateRegion(e.target.value)}
                className="nex-input bg-white px-3 py-2"
              >
                <option value="">Select state</option>
                {stateRegion &&
                  !(NIGERIAN_STATES as readonly string[]).includes(stateRegion) && (
                    <option value={stateRegion}>{stateRegion}</option>
                  )}
                {NIGERIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="biz-web" className="mb-1 block text-xs font-semibold text-[#061224]">
                Website
              </label>
              <input
                id="biz-web"
                type="url"
                placeholder="https://company.com"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="nex-input px-3 py-2"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="biz-reg-addr" className="mb-1 block text-xs font-semibold text-[#061224]">
                Registered Address <span className="text-red-500">*</span>
              </label>
              <input
                id="biz-reg-addr"
                type="text"
                placeholder="Registered corporate street address"
                value={registeredAddress}
                onChange={(e) => setRegisteredAddress(e.target.value)}
                className="nex-input px-3 py-2"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="biz-op-addr" className="mb-1 block text-xs font-semibold text-[#061224]">
                Operational Address
              </label>
              <input
                id="biz-op-addr"
                type="text"
                placeholder="Leave blank if same as registered address"
                value={operationalAddress}
                onChange={(e) => setOperationalAddress(e.target.value)}
                className="nex-input px-3 py-2"
              />
            </div>

            <div className="sm:col-span-2 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3.5 space-y-3">
              <div>
                <div className="text-xs font-bold text-[#031E49]">
                  Proof of Address <span className="text-red-500">*</span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Provide a recent Utility Bill, Corporate Bank Statement, or Electricity Meter Number.
                </p>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                {(
                  [
                    { value: 'UTILITY_BILL', label: 'Utility Bill' },
                    { value: 'BANK_STATEMENT', label: 'Bank Statement' },
                    { value: 'METER_NUMBER', label: 'Meter Number' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setProofOfAddressType(opt.value)}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                      proofOfAddressType === opt.value
                        ? 'border-[#031E49] bg-[#031E49] text-white'
                        : 'border-slate-200 bg-white text-[#031E49] hover:border-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {proofOfAddressType === 'METER_NUMBER' ? (
                <div>
                  <label htmlFor="biz-meter" className="mb-1 block text-xs font-semibold text-[#061224]">
                    Electricity Meter Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="biz-meter"
                    type="text"
                    inputMode="numeric"
                    value={proofOfAddressMeterNumber}
                    onChange={(e) => setProofOfAddressMeterNumber(e.target.value.replace(/[^\dA-Za-z-]/g, ''))}
                    placeholder="e.g. 45701150570"
                    className="nex-input bg-white px-3 py-2 font-mono"
                  />
                </div>
              ) : (
                <DocumentUploadField
                  id="biz-poa-doc"
                  label={
                    proofOfAddressType === 'BANK_STATEMENT'
                      ? 'Corporate Bank Statement (Last 3 Months)'
                      : 'Corporate Utility Bill (Last 3 Months)'
                  }
                  documentType={proofOfAddressType === 'BANK_STATEMENT' ? 'BANK_STATEMENT' : 'UTILITY_BILL'}
                  required
                  value={proofOfAddressDoc}
                  onChange={setProofOfAddressDoc}
                />
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#031E49]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void saveDraft(3, true)}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#031E49]"
              >
                <Save className="h-3.5 w-3.5" /> Save Draft
              </button>
              <button
                type="button"
                onClick={() => void handleNext()}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#031E49] px-4 py-2 text-xs font-bold text-white"
              >
                Save & Continue <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#031E49]">Authorized Representative</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Primary director or officer authorized to act on behalf of this business.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="rep-name" className="mb-1 block text-xs font-semibold text-[#061224]">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                id="rep-name"
                type="text"
                value={repFullName}
                onChange={(e) => setRepFullName(e.target.value)}
                className="nex-input px-3 py-2"
              />
            </div>
            <div>
              <label htmlFor="rep-title" className="mb-1 block text-xs font-semibold text-[#061224]">
                Title / Role <span className="text-red-500">*</span>
              </label>
              <input
                id="rep-title"
                type="text"
                value={repTitle}
                onChange={(e) => setRepTitle(e.target.value)}
                placeholder="e.g. Chief Executive Officer"
                className="nex-input px-3 py-2"
              />
            </div>
            <div>
              <label htmlFor="rep-email" className="mb-1 block text-xs font-semibold text-[#061224]">
                Email Address <span className="text-red-500">*</span>
              </label>
              <input
                id="rep-email"
                type="email"
                value={repEmail}
                onChange={(e) => setRepEmail(e.target.value)}
                className="nex-input px-3 py-2"
              />
            </div>
            <div>
              <label htmlFor="rep-phone" className="mb-1 block text-xs font-semibold text-[#061224]">
                Phone Number <span className="text-red-500">*</span>
              </label>
              <input
                id="rep-phone"
                type="tel"
                value={repPhone}
                onChange={(e) => setRepPhone(e.target.value)}
                className="nex-input px-3 py-2"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#031E49]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void saveDraft(4, true)}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#031E49]"
              >
                <Save className="h-3.5 w-3.5" /> Save Draft
              </button>
              <button
                type="button"
                onClick={() => void handleNext()}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#031E49] px-4 py-2 text-xs font-bold text-white"
              >
                Continue to KYB Documents <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 5 && (
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#031E49]">
              Registered Corporate Documents (KYB)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Upload all required incorporation filings. NexCheck Compliance Administrators review
              these documents before approving your company for Live API key creation.
            </p>
          </div>

          <div className="space-y-3">
            <DocumentUploadField
              id="doc-cac-cert"
              label="Certificate of Incorporation (CAC Certificate)"
              documentType="CAC_CERTIFICATE"
              required
              value={cacCertificateDoc}
              onChange={setCacCertificateDoc}
            />
            <DocumentUploadField
              id="doc-memart"
              label="Memorandum & Articles of Association (MEMART)"
              documentType="MEMART"
              required
              value={memartDoc}
              onChange={setMemartDoc}
            />
            <DocumentUploadField
              id="doc-status-report"
              label="CAC Status Report (Form CAC 1.1)"
              documentType="CAC_STATUS_REPORT"
              required
              value={statusReportDoc}
              onChange={setStatusReportDoc}
            />
            <DocumentUploadField
              id="doc-tin-cert"
              label="Tax Identification Number (TIN) Certificate (Optional)"
              documentType="TIN_CERTIFICATE"
              value={tinCertificateDoc}
              onChange={setTinCertificateDoc}
            />
            <DocumentUploadField
              id="doc-board-res"
              label="Board Resolution (Optional)"
              documentType="BOARD_RESOLUTION"
              value={boardResolutionDoc}
              onChange={setBoardResolutionDoc}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setStep(4)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#031E49]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void saveDraft(5, true)}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#031E49]"
              >
                <Save className="h-3.5 w-3.5" /> Save Draft
              </button>
              <button
                type="button"
                onClick={() => void handleNext()}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#031E49] px-4 py-2 text-xs font-bold text-white"
              >
                Review Business Profile <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 6 && (
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#031E49]">Review & Submit Business Profile</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Confirm all business details and KYB filings. Your company will enter Pending Review
              for administrator KYB & KYC approval.
            </p>
          </div>
          <dl className="grid gap-3 rounded-lg border border-slate-200 bg-[#F8FAFC] p-4 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-slate-500">Business Name</dt>
              <dd className="font-semibold text-[#031E49]">{legalName}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Type & Industry</dt>
              <dd className="font-semibold text-[#031E49]">
                {businessType} · {industry}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Registration & TIN</dt>
              <dd className="font-semibold text-[#031E49]">
                {registrationNumber} · TIN: <span className="font-mono">{tinNumber}</span>
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Official Contact</dt>
              <dd className="font-semibold text-[#031E49]">
                {officialEmail} · {officialPhone}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">State & Country</dt>
              <dd className="font-semibold text-[#031E49]">
                {stateRegion}, {countryOfRegistration}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Proof of Address</dt>
              <dd className="font-semibold text-[#031E49]">
                {proofOfAddressType === 'METER_NUMBER'
                  ? `Meter No: ${proofOfAddressMeterNumber}`
                  : `${proofOfAddressType.replace(/_/g, ' ')} (${proofOfAddressDoc?.filename || 'Uploaded'})`}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-slate-500">Registered Address</dt>
              <dd className="font-semibold text-[#031E49]">{registeredAddress}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Authorized Representative</dt>
              <dd className="font-semibold text-[#031E49]">
                {repFullName} ({repTitle}) — {repEmail}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Uploaded KYB Filings</dt>
              <dd className="font-semibold text-[#008751]">
                {uploadedDocsCount} compliance document(s) ready for review
              </dd>
            </div>
          </dl>

          <div className="flex items-center justify-between border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setStep(5)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#031E49]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>
            <button
              type="button"
              onClick={() => void handleSaveBusinessAndComplete()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#00B16A] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#00995b] disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Saving Business Profile...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Save & Complete Onboarding
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {step === 7 && (
        <div className="space-y-4 py-2">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#00B16A]/15 text-[#00B16A]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-lg font-bold text-[#031E49]">Business Onboarding Complete</h2>
            <p className="mx-auto mt-1 max-w-lg text-xs text-slate-600">
              <strong>{createdBusinessName || legalName}</strong> and your KYB documents have been
              submitted for compliance review. Once a NexCheck Administrator approves your company
              KYB & KYC, Live API key creation will unlock automatically.
            </p>
          </div>

          <NexCheckWalletCard initialWallet={provisionedWallet} compact />

          <div className="flex flex-wrap justify-center gap-2 pt-1">
            <Link
              href="/dashboard/business"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#031E49] px-4 py-2.5 text-xs font-bold text-white"
            >
              Open Business Dashboard
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/organizations?create=1"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-[#031E49]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Another Business
            </Link>
          </div>
        </div>
      )}
    </OnboardingShell>
  )
}
