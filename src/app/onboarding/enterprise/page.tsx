'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Landmark,
  Loader2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react'
import { OnboardingShell } from '@/components/onboarding/onboarding-shell'
import { DocumentUploadField } from '@/components/ui/document-upload-field'
import { ImageUploadField } from '@/components/ui/image-upload-field'
import { NexCheckWalletCard } from '@/components/wallet/nexcheck-wallet-card'
import { useAuth } from '@/context/auth-context'
import { useToast } from '@/context/toast-context'
import { ApiClientError, onboardingApi, organizationsApi } from '@/lib/api'
import { NIGERIAN_STATES } from '@/lib/nigerian-states'
import type {
  AuthorizedRepresentative,
  CustomerWalletData,
  ProofOfAddressType,
  UploadedOnboardingDocumentRef,
} from '@/lib/types'

const STEPS = [
  { number: 1, label: 'Welcome' },
  { number: 2, label: 'Institution' },
  { number: 3, label: 'Regulatory & Docs' },
  { number: 4, label: 'Contacts & Address' },
  { number: 5, label: 'Reps' },
  { number: 6, label: 'Compliance & Tech' },
  { number: 7, label: 'Complete' },
]

export default function EnterpriseOnboardingPage() {
  const router = useRouter()
  const { user, isLoading, restoreSession } = useAuth()
  const toast = useToast()

  const [step, setStep] = useState(1)
  const [completedSteps, setCompletedSteps] = useState<number[]>([])
  const [initializing, setInitializing] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedNotice, setSavedNotice] = useState<string | null>(null)
  const [completedDone, setCompletedDone] = useState(false)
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

  // Step 2: Institution Info
  const [legalName, setLegalName] = useState('')
  const [tradingName, setTradingName] = useState('')
  const [institutionType, setInstitutionType] = useState('Commercial Bank')
  const [countryOfRegistration, setCountryOfRegistration] = useState('Nigeria')
  const [logoUrl, setLogoUrl] = useState('')
  const [description, setDescription] = useState('')

  // Step 3: Regulatory, TIN & Corporate Documents
  const [registrationNumber, setRegistrationNumber] = useState('')
  const [tinNumber, setTinNumber] = useState('')
  const [regulatoryAuthority, setRegulatoryAuthority] = useState('Central Bank of Nigeria (CBN)')
  const [licenseNumber, setLicenseNumber] = useState('')
  const [regulatoryIdentifier, setRegulatoryIdentifier] = useState('')
  const [cacCertificateDoc, setCacCertificateDoc] = useState<UploadedOnboardingDocumentRef | null>(null)
  const [memartDoc, setMemartDoc] = useState<UploadedOnboardingDocumentRef | null>(null)
  const [statusReportDoc, setStatusReportDoc] = useState<UploadedOnboardingDocumentRef | null>(null)
  const [regulatoryLicenseDoc, setRegulatoryLicenseDoc] =
    useState<UploadedOnboardingDocumentRef | null>(null)
  const [tinCertificateDoc, setTinCertificateDoc] = useState<UploadedOnboardingDocumentRef | null>(null)

  // Step 4: Official Contact, State & Proof of Address
  const [officialEmail, setOfficialEmail] = useState('')
  const [officialPhone, setOfficialPhone] = useState('')
  const [website, setWebsite] = useState('')
  const [stateRegion, setStateRegion] = useState('')
  const [registeredAddress, setRegisteredAddress] = useState('')
  const [operationalAddress, setOperationalAddress] = useState('')
  const [proofOfAddressType, setProofOfAddressType] = useState<ProofOfAddressType>('UTILITY_BILL')
  const [proofOfAddressDoc, setProofOfAddressDoc] = useState<UploadedOnboardingDocumentRef | null>(null)
  const [proofOfAddressMeterNumber, setProofOfAddressMeterNumber] = useState('')

  // Step 5: Authorized Representatives
  const [reps, setReps] = useState<AuthorizedRepresentative[]>([
    { fullName: '', title: 'Executive Director', email: '', phone: '' },
  ])

  // Step 6: Compliance & Technical Contacts
  const [complianceContactName, setComplianceContactName] = useState('')
  const [complianceContactEmail, setComplianceContactEmail] = useState('')
  const [complianceContactPhone, setComplianceContactPhone] = useState('')
  const [technicalContactName, setTechnicalContactName] = useState('')
  const [technicalContactEmail, setTechnicalContactEmail] = useState('')
  const [technicalContactPhone, setTechnicalContactPhone] = useState('')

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
    if (user.accountType !== 'BANKING_ENTERPRISE') {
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
        setInstitutionType((d.institutionType as string) || 'Commercial Bank')
        setCountryOfRegistration((d.countryOfRegistration as string) || 'Nigeria')
        setLogoUrl((d.logoUrl as string) || '')
        setDescription((d.description as string) || '')
        setRegistrationNumber((d.registrationNumber as string) || '')
        setTinNumber((d.tinNumber as string) || '')
        setRegulatoryAuthority(
          (d.regulatoryAuthority as string) || 'Central Bank of Nigeria (CBN)'
        )
        setLicenseNumber((d.licenseNumber as string) || '')
        setRegulatoryIdentifier((d.regulatoryIdentifier as string) || '')
        setCacCertificateDoc((d.cacCertificateDoc as UploadedOnboardingDocumentRef | null) || null)
        setMemartDoc((d.memartDoc as UploadedOnboardingDocumentRef | null) || null)
        setStatusReportDoc((d.statusReportDoc as UploadedOnboardingDocumentRef | null) || null)
        setRegulatoryLicenseDoc(
          (d.regulatoryLicenseDoc as UploadedOnboardingDocumentRef | null) || null
        )
        setTinCertificateDoc((d.tinCertificateDoc as UploadedOnboardingDocumentRef | null) || null)
        setOfficialEmail((d.officialEmail as string) || user.email)
        setOfficialPhone((d.officialPhone as string) || user.phoneNumber)
        setWebsite((d.website as string) || '')
        setStateRegion((d.state as string) || '')
        setRegisteredAddress((d.registeredAddress as string) || '')
        setOperationalAddress((d.operationalAddress as string) || '')
        setProofOfAddressType(((d.proofOfAddressType as ProofOfAddressType) || 'UTILITY_BILL'))
        setProofOfAddressDoc((d.proofOfAddressDoc as UploadedOnboardingDocumentRef | null) || null)
        setProofOfAddressMeterNumber((d.proofOfAddressMeterNumber as string) || '')
        if (Array.isArray(d.reps) && d.reps.length > 0) {
          setReps(d.reps as AuthorizedRepresentative[])
        } else {
          setReps([
            {
              fullName: user.fullName,
              title: 'Authorized Signatory',
              email: user.email,
              phone: user.phoneNumber,
            },
          ])
        }
        setComplianceContactName((d.complianceContactName as string) || '')
        setComplianceContactEmail((d.complianceContactEmail as string) || '')
        setComplianceContactPhone((d.complianceContactPhone as string) || '')
        setTechnicalContactName((d.technicalContactName as string) || '')
        setTechnicalContactEmail((d.technicalContactEmail as string) || '')
        setTechnicalContactPhone((d.technicalContactPhone as string) || '')

        if (progress.onboardingStatus === 'COMPLETED') {
          setCompletedDone(true)
          setStep(7)
        } else {
          setStep(Math.min(progress.currentStep || 1, 7))
        }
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
      institutionType,
      countryOfRegistration,
      logoUrl,
      description,
      registrationNumber,
      tinNumber,
      regulatoryAuthority,
      licenseNumber,
      regulatoryIdentifier,
      cacCertificateDoc,
      memartDoc,
      statusReportDoc,
      regulatoryLicenseDoc,
      tinCertificateDoc,
      officialEmail,
      officialPhone,
      website,
      state: stateRegion,
      registeredAddress,
      operationalAddress,
      proofOfAddressType,
      proofOfAddressDoc,
      proofOfAddressMeterNumber,
      reps,
      complianceContactName,
      complianceContactEmail,
      complianceContactPhone,
      technicalContactName,
      technicalContactEmail,
      technicalContactPhone,
    }
  }

  function validateStep(current: number): string | null {
    if (current === 2) {
      if (legalName.trim().length < 2) return 'Enter the institution legal name.'
      if (institutionType.trim().length < 2) return 'Select the institution type.'
      if (countryOfRegistration.trim().length < 2) return 'Enter the country of operation.'
    }
    if (current === 3) {
      if (registrationNumber.trim().length < 2) return 'Enter corporate registration number.'
      if (!/^\d{8,14}$/.test(tinNumber.trim()))
        return 'Enter a valid Tax Identification Number (TIN) containing 8 to 14 digits only.'
      if (!cacCertificateDoc) return 'Upload Certificate of Incorporation (CAC Certificate).'
      if (!memartDoc) return 'Upload Memorandum & Articles of Association (MEMART).'
      if (!statusReportDoc) return 'Upload CAC Status Report (Form CAC 1.1).'
      if (!regulatoryLicenseDoc) return 'Upload your Regulatory / Banking Operating License.'
    }
    if (current === 4) {
      if (!officialEmail.includes('@')) return 'Enter a valid official institutional email.'
      if (officialPhone.trim().length < 7) return 'Enter a valid official phone number.'
      if (stateRegion.trim().length < 2) return 'Select your institution state.'
      if (registeredAddress.trim().length < 5) return 'Enter the registered head-office address.'
      if (proofOfAddressType === 'METER_NUMBER') {
        if (proofOfAddressMeterNumber.trim().length < 6)
          return 'Enter your electricity meter number as proof of address.'
      } else if (!proofOfAddressDoc) {
        return `Upload your ${proofOfAddressType === 'BANK_STATEMENT' ? 'bank statement' : 'utility bill'} as proof of address.`
      }
    }
    if (current === 5) {
      if (reps.length === 0) return 'At least one authorized representative is required.'
      for (const r of reps) {
        if (
          r.fullName.trim().length < 2 ||
          r.title.trim().length < 2 ||
          !r.email.includes('@') ||
          r.phone.trim().length < 7
        ) {
          return 'Complete name, title, email, and phone for all authorized representatives.'
        }
      }
    }
    if (current === 6) {
      if (
        complianceContactName.trim().length < 2 ||
        !complianceContactEmail.includes('@') ||
        complianceContactPhone.trim().length < 7
      ) {
        return 'Complete all Compliance Contact details.'
      }
      if (
        technicalContactName.trim().length < 2 ||
        !technicalContactEmail.includes('@') ||
        technicalContactPhone.trim().length < 7
      ) {
        return 'Complete all Technical Contact details.'
      }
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
        setSavedNotice('Institutional onboarding draft saved.')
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
    await saveDraft(Math.min(step + 1, 7))
  }

  async function handleSubmitEnterprise() {
    for (const s of [2, 3, 4, 5, 6]) {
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
      if (regulatoryLicenseDoc) {
        uploadedDocuments.push({
          ...regulatoryLicenseDoc,
          documentType: 'REGULATORY_LICENSE',
          documentTitle: 'Regulatory / Banking Operating License',
          documentNumber: licenseNumber.trim() || null,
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
      if (proofOfAddressType !== 'METER_NUMBER' && proofOfAddressDoc) {
        uploadedDocuments.push({
          ...proofOfAddressDoc,
          documentType: proofOfAddressType === 'BANK_STATEMENT' ? 'BANK_STATEMENT' : 'UTILITY_BILL',
          documentTitle:
            proofOfAddressType === 'BANK_STATEMENT'
              ? 'Proof of Address (Institutional Bank Statement)'
              : 'Proof of Address (Utility Bill)',
        })
      }

      await organizationsApi.create({
        kind: 'BANKING_ENTERPRISE',
        legalName: legalName.trim(),
        tradingName: tradingName.trim() || null,
        institutionType: institutionType.trim(),
        countryOfRegistration: countryOfRegistration.trim(),
        state: stateRegion.trim(),
        registrationNumber: registrationNumber.trim(),
        tinNumber: tinNumber.trim(),
        regulatoryAuthority: regulatoryAuthority.trim() || null,
        licenseNumber: licenseNumber.trim() || null,
        regulatoryIdentifier: regulatoryIdentifier.trim() || null,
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
        authorizedRepresentatives: reps.map((r) => ({
          fullName: r.fullName.trim(),
          title: r.title.trim(),
          email: r.email.trim(),
          phone: r.phone.trim(),
        })),
        complianceContactName: complianceContactName.trim(),
        complianceContactEmail: complianceContactEmail.trim(),
        complianceContactPhone: complianceContactPhone.trim(),
        technicalContactName: technicalContactName.trim(),
        technicalContactEmail: technicalContactEmail.trim(),
        technicalContactPhone: technicalContactPhone.trim(),
        kybDocumentsMetadata: uploadedDocuments.map((d) => ({
          documentType: d.documentType,
          referenceNumber: d.documentNumber ?? null,
          prepared: true,
        })),
        uploadedDocuments,
        submitForReview: true,
      })

      const completion = await onboardingApi.complete()
      setProvisionedWallet(completion.wallet ?? null)
      await restoreSession()
      setCompletedSteps([1, 2, 3, 4, 5, 6, 7])
      setCompletedDone(true)
      toast.success('Institutional onboarding submitted and wallet initialized.')
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to save enterprise profile.')
    } finally {
      setSaving(false)
    }
  }

  if (isLoading || initializing || !user) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#F8FAFC]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#031E49]">
          <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
          Loading enterprise onboarding...
        </div>
      </div>
    )
  }

  return (
    <OnboardingShell
      title="Banking / Enterprise Institutional Onboarding"
      subtitle="Register your financial institution, upload registered & regulatory filings, and configure compliance contacts."
      steps={STEPS}
      currentStep={step}
      completedSteps={completedSteps}
    >
      {step === 1 && (
        <div className="space-y-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#031E49] text-[#00B16A]">
            <Landmark className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#031E49]">
              Institutional Onboarding & Compliance Readiness
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Complete your Banking / Enterprise institutional profile. Mandatory 2FA is active on
              your account, your corporate documents (CAC Certificate, MEMART, Status Report,
              Regulatory License, and Proof of Address) are routed to NexCheck compliance for
              approval before Live API keys are enabled.
            </p>
          </div>
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => void handleNext()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#031E49] px-4 py-2 text-xs font-bold text-white"
            >
              Start Institutional Onboarding <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <h2 className="text-base font-bold text-[#031E49]">Institution Information</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ent-legal" className="mb-1 block text-xs font-semibold text-[#061224]">
                Institution Legal Name <span className="text-red-500">*</span>
              </label>
              <input
                id="ent-legal"
                type="text"
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
                className="nex-input px-3 py-2"
              />
            </div>
            <div>
              <label htmlFor="ent-trading" className="mb-1 block text-xs font-semibold text-[#061224]">
                Trading Name
              </label>
              <input
                id="ent-trading"
                type="text"
                value={tradingName}
                onChange={(e) => setTradingName(e.target.value)}
                className="nex-input px-3 py-2"
              />
            </div>
            <div>
              <label htmlFor="ent-type" className="mb-1 block text-xs font-semibold text-[#061224]">
                Institution Type <span className="text-red-500">*</span>
              </label>
              <select
                id="ent-type"
                value={institutionType}
                onChange={(e) => setInstitutionType(e.target.value)}
                className="nex-input bg-white px-3 py-2"
              >
                <option value="Commercial Bank">Commercial Bank</option>
                <option value="Microfinance Bank (MFB)">Microfinance Bank (MFB)</option>
                <option value="Payment Service Bank (PSB)">Payment Service Bank (PSB)</option>
                <option value="Payment Service Provider (PSP)">Payment Service Provider (PSP)</option>
                <option value="Switch / Clearing Institution">Switch / Clearing Institution</option>
                <option value="Regulated Enterprise">Regulated Enterprise</option>
              </select>
            </div>
            <div>
              <label htmlFor="ent-country" className="mb-1 block text-xs font-semibold text-[#061224]">
                Country <span className="text-red-500">*</span>
              </label>
              <input
                id="ent-country"
                type="text"
                value={countryOfRegistration}
                onChange={(e) => setCountryOfRegistration(e.target.value)}
                className="nex-input px-3 py-2"
              />
            </div>
            <div className="sm:col-span-2">
              <ImageUploadField
                id="ent-logo"
                label="Institution Logo"
                purpose="ORGANIZATION_LOGO"
                value={logoUrl}
                onChange={setLogoUrl}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="ent-desc" className="mb-1 block text-xs font-semibold text-[#061224]">
                Institution Overview
              </label>
              <textarea
                id="ent-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="nex-input px-3 py-2"
              />
            </div>
          </div>
          <div className="flex justify-between border-t border-slate-100 pt-3">
            <button type="button" onClick={() => setStep(1)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#031E49]">
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>
            <div className="flex gap-2">
              <button type="button" onClick={() => void saveDraft(2, true)} disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#031E49]">
                <Save className="h-3.5 w-3.5" /> Save Draft
              </button>
              <button type="button" onClick={() => void handleNext()} disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-[#031E49] px-4 py-2 text-xs font-bold text-white">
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
              Regulatory Details, TIN & Corporate Documents
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Provide corporate registration, TIN digits, licensing identifiers, and upload your
              registered institutional documents for compliance approval.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ent-reg" className="mb-1 block text-xs font-semibold text-[#061224]">
                Corporate Registration Number <span className="text-red-500">*</span>
              </label>
              <input id="ent-reg" type="text" value={registrationNumber} onChange={(e) => setRegistrationNumber(e.target.value)} placeholder="e.g. RC-998877" className="nex-input px-3 py-2" />
            </div>
            <div>
              <label htmlFor="ent-tin" className="mb-1 block text-xs font-semibold text-[#061224]">
                Tax Identification Number (TIN — Digits Only) <span className="text-red-500">*</span>
              </label>
              <input
                id="ent-tin"
                type="text"
                inputMode="numeric"
                maxLength={14}
                value={tinNumber}
                onChange={(e) => setTinNumber(e.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 21456789001"
                className="nex-input px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label htmlFor="ent-auth" className="mb-1 block text-xs font-semibold text-[#061224]">
                Regulatory Authority
              </label>
              <input id="ent-auth" type="text" value={regulatoryAuthority} onChange={(e) => setRegulatoryAuthority(e.target.value)} className="nex-input px-3 py-2" />
            </div>
            <div>
              <label htmlFor="ent-license" className="mb-1 block text-xs font-semibold text-[#061224]">
                Operating License Number
              </label>
              <input id="ent-license" type="text" value={licenseNumber} onChange={(e) => setLicenseNumber(e.target.value)} placeholder="e.g. CBN-CB-2026-011" className="nex-input px-3 py-2" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="ent-reg-id" className="mb-1 block text-xs font-semibold text-[#061224]">
                Regulatory Identifier / Institution Code
              </label>
              <input id="ent-reg-id" type="text" value={regulatoryIdentifier} onChange={(e) => setRegulatoryIdentifier(e.target.value)} placeholder="e.g. CBN-INST-044" className="nex-input px-3 py-2" />
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-100 pt-3">
            <h3 className="text-xs font-bold text-[#031E49]">Required Registered Filings (KYB)</h3>
            <DocumentUploadField
              id="ent-doc-cac"
              label="Certificate of Incorporation (CAC Certificate)"
              documentType="CAC_CERTIFICATE"
              required
              value={cacCertificateDoc}
              onChange={setCacCertificateDoc}
            />
            <DocumentUploadField
              id="ent-doc-memart"
              label="Memorandum & Articles of Association (MEMART)"
              documentType="MEMART"
              required
              value={memartDoc}
              onChange={setMemartDoc}
            />
            <DocumentUploadField
              id="ent-doc-status"
              label="CAC Status Report (Form CAC 1.1)"
              documentType="CAC_STATUS_REPORT"
              required
              value={statusReportDoc}
              onChange={setStatusReportDoc}
            />
            <DocumentUploadField
              id="ent-doc-license"
              label="CBN / Regulatory Operating License"
              documentType="REGULATORY_LICENSE"
              required
              value={regulatoryLicenseDoc}
              onChange={setRegulatoryLicenseDoc}
            />
            <DocumentUploadField
              id="ent-doc-tin"
              label="TIN Certificate (Optional)"
              documentType="TIN_CERTIFICATE"
              value={tinCertificateDoc}
              onChange={setTinCertificateDoc}
            />
          </div>

          <div className="flex justify-between border-t border-slate-100 pt-3">
            <button type="button" onClick={() => setStep(2)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#031E49]">
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>
            <div className="flex gap-2">
              <button type="button" onClick={() => void saveDraft(3, true)} disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#031E49]">
                <Save className="h-3.5 w-3.5" /> Save Draft
              </button>
              <button type="button" onClick={() => void handleNext()} disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-[#031E49] px-4 py-2 text-xs font-bold text-white">
                Save & Continue <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-4">
          <h2 className="text-base font-bold text-[#031E49]">
            Official Contact, State & Proof of Address
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ent-email" className="mb-1 block text-xs font-semibold text-[#061224]">
                Official Business Email <span className="text-red-500">*</span>
              </label>
              <input id="ent-email" type="email" value={officialEmail} onChange={(e) => setOfficialEmail(e.target.value)} className="nex-input px-3 py-2" />
            </div>
            <div>
              <label htmlFor="ent-phone" className="mb-1 block text-xs font-semibold text-[#061224]">
                Official Phone Number <span className="text-red-500">*</span>
              </label>
              <input id="ent-phone" type="tel" value={officialPhone} onChange={(e) => setOfficialPhone(e.target.value)} className="nex-input px-3 py-2" />
            </div>
            <div>
              <label htmlFor="ent-state" className="mb-1 block text-xs font-semibold text-[#061224]">
                State <span className="text-red-500">*</span>
              </label>
              <select
                id="ent-state"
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
              <label htmlFor="ent-web" className="mb-1 block text-xs font-semibold text-[#061224]">
                Official Website
              </label>
              <input id="ent-web" type="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://institution.com" className="nex-input px-3 py-2" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="ent-reg-addr" className="mb-1 block text-xs font-semibold text-[#061224]">
                Registered Head Office Address <span className="text-red-500">*</span>
              </label>
              <input id="ent-reg-addr" type="text" value={registeredAddress} onChange={(e) => setRegisteredAddress(e.target.value)} className="nex-input px-3 py-2" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="ent-op-addr" className="mb-1 block text-xs font-semibold text-[#061224]">
                Operational Address
              </label>
              <input id="ent-op-addr" type="text" value={operationalAddress} onChange={(e) => setOperationalAddress(e.target.value)} className="nex-input px-3 py-2" />
            </div>

            <div className="sm:col-span-2 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3.5 space-y-3">
              <div>
                <div className="text-xs font-bold text-[#031E49]">
                  Proof of Head Office Address <span className="text-red-500">*</span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Provide a recent Utility Bill, Bank Statement, or Electricity Meter Number.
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
                  <label htmlFor="ent-meter" className="mb-1 block text-xs font-semibold text-[#061224]">
                    Electricity Meter Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="ent-meter"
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
                  id="ent-poa-doc"
                  label={
                    proofOfAddressType === 'BANK_STATEMENT'
                      ? 'Institutional Bank Statement'
                      : 'Head Office Utility Bill'
                  }
                  documentType={proofOfAddressType === 'BANK_STATEMENT' ? 'BANK_STATEMENT' : 'UTILITY_BILL'}
                  required
                  value={proofOfAddressDoc}
                  onChange={setProofOfAddressDoc}
                />
              )}
            </div>
          </div>
          <div className="flex justify-between border-t border-slate-100 pt-3">
            <button type="button" onClick={() => setStep(3)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#031E49]">
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>
            <div className="flex gap-2">
              <button type="button" onClick={() => void saveDraft(4, true)} disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#031E49]">
                <Save className="h-3.5 w-3.5" /> Save Draft
              </button>
              <button type="button" onClick={() => void handleNext()} disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-[#031E49] px-4 py-2 text-xs font-bold text-white">
                Save & Continue <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 5 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#031E49]">Authorized Representatives</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Add one or more authorized institutional signatories.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setReps((prev) => [...prev, { fullName: '', title: '', email: '', phone: '' }])
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#031E49]"
            >
              <Plus className="h-3.5 w-3.5" /> Add Representative
            </button>
          </div>

          <div className="space-y-3">
            {reps.map((rep, idx) => (
              <div key={idx} className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold text-[#031E49]">
                    Representative {idx + 1}
                  </span>
                  {reps.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setReps((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-xs font-semibold text-red-600 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Full Name *"
                    value={rep.fullName}
                    onChange={(e) =>
                      setReps((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, fullName: e.target.value } : item))
                      )
                    }
                    className="nex-input px-3 py-2"
                  />
                  <input
                    type="text"
                    placeholder="Title / Role *"
                    value={rep.title}
                    onChange={(e) =>
                      setReps((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, title: e.target.value } : item))
                      )
                    }
                    className="nex-input px-3 py-2"
                  />
                  <input
                    type="email"
                    placeholder="Official Email *"
                    value={rep.email}
                    onChange={(e) =>
                      setReps((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, email: e.target.value } : item))
                      )
                    }
                    className="nex-input px-3 py-2"
                  />
                  <input
                    type="tel"
                    placeholder="Phone Number *"
                    value={rep.phone}
                    onChange={(e) =>
                      setReps((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, phone: e.target.value } : item))
                      )
                    }
                    className="nex-input px-3 py-2"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-between border-t border-slate-100 pt-3">
            <button type="button" onClick={() => setStep(4)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#031E49]">
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>
            <div className="flex gap-2">
              <button type="button" onClick={() => void saveDraft(5, true)} disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#031E49]">
                <Save className="h-3.5 w-3.5" /> Save Draft
              </button>
              <button type="button" onClick={() => void handleNext()} disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-[#031E49] px-4 py-2 text-xs font-bold text-white">
                Save & Continue <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 6 && (
        <div className="space-y-4">
          <h2 className="text-base font-bold text-[#031E49]">
            Compliance & Technical Contact Information
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2.5 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3.5">
              <h3 className="text-xs font-bold text-[#031E49]">Compliance Officer / Contact</h3>
              <input id="comp-name" type="text" placeholder="Full Name *" value={complianceContactName} onChange={(e) => setComplianceContactName(e.target.value)} className="nex-input px-3 py-2" />
              <input id="comp-email" type="email" placeholder="Compliance Email *" value={complianceContactEmail} onChange={(e) => setComplianceContactEmail(e.target.value)} className="nex-input px-3 py-2" />
              <input id="comp-phone" type="tel" placeholder="Compliance Phone *" value={complianceContactPhone} onChange={(e) => setComplianceContactPhone(e.target.value)} className="nex-input px-3 py-2" />
            </div>
            <div className="space-y-2.5 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3.5">
              <h3 className="text-xs font-bold text-[#031E49]">Technical / Engineering Contact</h3>
              <input id="tech-name" type="text" placeholder="Full Name *" value={technicalContactName} onChange={(e) => setTechnicalContactName(e.target.value)} className="nex-input px-3 py-2" />
              <input id="tech-email" type="email" placeholder="Technical Email *" value={technicalContactEmail} onChange={(e) => setTechnicalContactEmail(e.target.value)} className="nex-input px-3 py-2" />
              <input id="tech-phone" type="tel" placeholder="Technical Phone *" value={technicalContactPhone} onChange={(e) => setTechnicalContactPhone(e.target.value)} className="nex-input px-3 py-2" />
            </div>
          </div>

          <div className="flex justify-between border-t border-slate-100 pt-3">
            <button type="button" onClick={() => setStep(5)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#031E49]">
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>
            <div className="flex gap-2">
              <button type="button" onClick={() => void saveDraft(6, true)} disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#031E49]">
                <Save className="h-3.5 w-3.5" /> Save Draft
              </button>
              <button type="button" onClick={() => void handleNext()} disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-[#031E49] px-4 py-2 text-xs font-bold text-white">
                Review Institutional Profile <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 7 && !completedDone && (
        <div className="space-y-4">
          <h2 className="text-base font-bold text-[#031E49]">
            Review & Submit Institutional Profile
          </h2>
          <dl className="grid gap-3 rounded-lg border border-slate-200 bg-[#F8FAFC] p-4 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-slate-500">Institution Legal Name</dt>
              <dd className="font-semibold text-[#031E49]">{legalName}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Institution Type</dt>
              <dd className="font-semibold text-[#031E49]">{institutionType}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Registration & TIN</dt>
              <dd className="font-semibold text-[#031E49]">
                {registrationNumber} · TIN: <span className="font-mono">{tinNumber}</span>
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">State & Proof of Address</dt>
              <dd className="font-semibold text-[#031E49]">
                {stateRegion} ·{' '}
                {proofOfAddressType === 'METER_NUMBER'
                  ? `Meter ${proofOfAddressMeterNumber}`
                  : proofOfAddressType.replace(/_/g, ' ')}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Compliance Contact</dt>
              <dd className="font-semibold text-[#031E49]">
                {complianceContactName} ({complianceContactEmail})
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Technical Contact</dt>
              <dd className="font-semibold text-[#031E49]">
                {technicalContactName} ({technicalContactEmail})
              </dd>
            </div>
          </dl>

          <div className="flex justify-between border-t border-slate-100 pt-3">
            <button type="button" onClick={() => setStep(6)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#031E49]">
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>
            <button
              type="button"
              onClick={() => void handleSubmitEnterprise()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#00B16A] px-4 py-2 text-xs font-bold text-white"
            >
              {saving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Submitting Profile...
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

      {step === 7 && completedDone && (
        <div className="space-y-4 py-2">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#00B16A]/15 text-[#00B16A]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-lg font-bold text-[#031E49]">
              Institutional Onboarding Complete
            </h2>
            <p className="mx-auto mt-1 max-w-lg text-xs text-slate-600">
              Your Banking / Enterprise profile and regulatory documents for{' '}
              <strong>{legalName}</strong> have been submitted for NexCheck compliance review.
            </p>
          </div>

          <NexCheckWalletCard initialWallet={provisionedWallet} compact />

          <div className="flex justify-center pt-1">
            <Link
              href="/dashboard/enterprise"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#031E49] px-5 py-2.5 text-xs font-bold text-white"
            >
              Open Enterprise Command Center <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}
    </OnboardingShell>
  )
}
