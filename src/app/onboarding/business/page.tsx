'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Loader2,
  Plus,
  Save,
} from 'lucide-react'
import { OnboardingShell } from '@/components/onboarding/onboarding-shell'
import { ImageUploadField } from '@/components/ui/image-upload-field'
import { useAuth } from '@/context/auth-context'
import { ApiClientError, onboardingApi, organizationsApi } from '@/lib/api'
import { BUSINESS_INDUSTRIES } from '@/lib/industries'

const STEPS = [
  { number: 1, label: 'Welcome' },
  { number: 2, label: 'Business Info' },
  { number: 3, label: 'Contact' },
  { number: 4, label: 'Representative' },
  { number: 5, label: 'Review' },
  { number: 6, label: 'Complete' },
]

export default function BusinessOnboardingPage() {
  const router = useRouter()
  const { user, isLoading, restoreSession } = useAuth()

  const [step, setStep] = useState(1)
  const [completedSteps, setCompletedSteps] = useState<number[]>([])
  const [initializing, setInitializing] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedNotice, setSavedNotice] = useState<string | null>(null)
  const [createdBusinessName, setCreatedBusinessName] = useState<string | null>(null)

  // Step 2: Business information
  const [legalName, setLegalName] = useState('')
  const [tradingName, setTradingName] = useState('')
  const [businessType, setBusinessType] = useState('Limited Liability Company')
  const [industry, setIndustry] = useState('')
  const [countryOfRegistration, setCountryOfRegistration] = useState('Nigeria')
  const [registrationNumber, setRegistrationNumber] = useState('')
  const [logoUrl, setLogoUrl] = useState('')
  const [description, setDescription] = useState('')

  // Step 3: Business contact
  const [officialEmail, setOfficialEmail] = useState('')
  const [officialPhone, setOfficialPhone] = useState('')
  const [website, setWebsite] = useState('')
  const [registeredAddress, setRegisteredAddress] = useState('')
  const [operationalAddress, setOperationalAddress] = useState('')

  // Step 4: Authorized representative
  const [repFullName, setRepFullName] = useState('')
  const [repTitle, setRepTitle] = useState('')
  const [repEmail, setRepEmail] = useState('')
  const [repPhone, setRepPhone] = useState('')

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
        setLogoUrl((d.logoUrl as string) || '')
        setDescription((d.description as string) || '')
        setOfficialEmail((d.officialEmail as string) || user.email)
        setOfficialPhone((d.officialPhone as string) || user.phoneNumber)
        setWebsite((d.website as string) || '')
        setRegisteredAddress((d.registeredAddress as string) || '')
        setOperationalAddress((d.operationalAddress as string) || '')
        setRepFullName((d.repFullName as string) || user.fullName)
        setRepTitle((d.repTitle as string) || 'Authorized Director')
        setRepEmail((d.repEmail as string) || user.email)
        setRepPhone((d.repPhone as string) || user.phoneNumber)
        setStep(
          progress.onboardingStatus === 'COMPLETED' ? 6 : Math.min(progress.currentStep || 1, 6)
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
      logoUrl,
      description,
      officialEmail,
      officialPhone,
      website,
      registeredAddress,
      operationalAddress,
      repFullName,
      repTitle,
      repEmail,
      repPhone,
    }
  }

  function validateStep(current: number): string | null {
    if (current === 2) {
      if (legalName.trim().length < 2) return 'Enter your registered business name.'
      if (businessType.trim().length < 2) return 'Select or enter your business type.'
      if (industry.trim().length < 2) return 'Select your business industry.'
      if (countryOfRegistration.trim().length < 2) return 'Enter country of registration.'
      if (registrationNumber.trim().length < 2) return 'Enter your business registration number (e.g. RC/BN).'
    }
    if (current === 3) {
      if (!officialEmail.includes('@')) return 'Enter a valid business email address.'
      if (officialPhone.trim().length < 7) return 'Enter a valid business phone number.'
      if (registeredAddress.trim().length < 5) return 'Enter the business registered address.'
    }
    if (current === 4) {
      if (repFullName.trim().length < 2) return 'Enter the authorized representative full name.'
      if (repTitle.trim().length < 2) return 'Enter the representative title/role.'
      if (!repEmail.includes('@')) return 'Enter a valid representative email.'
      if (repPhone.trim().length < 7) return 'Enter a valid representative phone number.'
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
    await saveDraft(Math.min(step + 1, 5))
  }

  async function handleSaveBusinessAndComplete() {
    setSaving(true)
    setError(null)
    try {
      const created = await organizationsApi.create({
        kind: 'BUSINESS_CORPORATE',
        legalName: legalName.trim(),
        tradingName: tradingName.trim() || null,
        businessType: businessType.trim(),
        industry: industry.trim(),
        countryOfRegistration: countryOfRegistration.trim(),
        registrationNumber: registrationNumber.trim(),
        officialEmail: officialEmail.trim(),
        officialPhone: officialPhone.trim(),
        website: website.trim() || null,
        registeredAddress: registeredAddress.trim(),
        operationalAddress: operationalAddress.trim() || null,
        logoUrl: logoUrl.trim() || null,
        description: description.trim() || null,
        authorizedRepresentative: {
          fullName: repFullName.trim(),
          title: repTitle.trim(),
          email: repEmail.trim(),
          phone: repPhone.trim(),
        },
        kybDocumentsMetadata: [
          {
            documentType: 'CERTIFICATE_OF_INCORPORATION',
            referenceNumber: registrationNumber.trim(),
            prepared: true,
          },
        ],
        submitForReview: true,
      })
      setCreatedBusinessName(created.legalName)
      await onboardingApi.complete()
      await restoreSession()
      setCompletedSteps([1, 2, 3, 4, 5, 6])
      setStep(6)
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

  return (
    <OnboardingShell
      title="Business / Corporate Onboarding"
      subtitle="Register your primary business profile. You can add and switch between multiple businesses anytime under this same account."
      steps={STEPS}
      currentStep={step}
      completedSteps={completedSteps}
      savedNotice={savedNotice}
    >
      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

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
              Set up your first corporate profile under <strong>{user.email}</strong>. After
              completing this profile, you can create and manage additional businesses without
              registering separate login accounts.
            </p>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
              <div className="text-xs font-bold text-[#031E49]">Business Identity</div>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Legal name, RC/registration number, industry, and description.
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
              <div className="text-xs font-bold text-[#031E49]">Contact & Representative</div>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Official addresses, business contact info, and authorized director.
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
              <div className="text-xs font-bold text-[#031E49]">KYB Review Readiness</div>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Submitted in Pending Review status until compliance verification.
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
              Enter your registered entity details as recorded with your corporate registry.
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
                className="nex-input px-3 py-2"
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
                Registration Number <span className="text-red-500">*</span>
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
            <h2 className="text-base font-bold text-[#031E49]">Business Contact Information</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Official communication channels and physical office addresses.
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
            <div className="sm:col-span-2">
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
                Review Business Profile <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 5 && (
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#031E49]">Review & Save Business Profile</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Confirm your details. Your business will enter Pending Review status for KYB
              verification.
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
              <dt className="text-slate-500">Registration</dt>
              <dd className="font-semibold text-[#031E49]">
                {registrationNumber} ({countryOfRegistration})
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Official Contact</dt>
              <dd className="font-semibold text-[#031E49]">
                {officialEmail} · {officialPhone}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-slate-500">Registered Address</dt>
              <dd className="font-semibold text-[#031E49]">{registeredAddress}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-slate-500">Authorized Representative</dt>
              <dd className="font-semibold text-[#031E49]">
                {repFullName} ({repTitle}) — {repEmail}
              </dd>
            </div>
          </dl>

          <div className="flex items-center justify-between border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setStep(4)}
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

      {step === 6 && (
        <div className="space-y-4 py-2 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#00B16A]/15 text-[#00B16A]">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#031E49]">Business Onboarding Complete</h2>
            <p className="mx-auto mt-1 max-w-md text-xs text-slate-600">
              <strong>{createdBusinessName || legalName}</strong> has been created and queued for
              compliance review. You can now manage your business profile, invite team members, or
              add additional businesses under this account.
            </p>
          </div>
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
