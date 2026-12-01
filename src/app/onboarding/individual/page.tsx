'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Save,
  UserCheck,
} from 'lucide-react'
import { OnboardingShell } from '@/components/onboarding/onboarding-shell'
import { DocumentUploadField } from '@/components/ui/document-upload-field'
import { ImageUploadField } from '@/components/ui/image-upload-field'
import { NexCheckWalletCard } from '@/components/wallet/nexcheck-wallet-card'
import { useAuth } from '@/context/auth-context'
import { useToast } from '@/context/toast-context'
import { ApiClientError, onboardingApi, profileApi } from '@/lib/api'
import { NIGERIAN_STATES } from '@/lib/nigerian-states'
import type {
  CustomerWalletData,
  ProofOfAddressType,
  UploadedOnboardingDocumentRef,
} from '@/lib/types'

const STEPS = [
  { number: 1, label: 'Welcome' },
  { number: 2, label: 'Personal' },
  { number: 3, label: 'Address' },
  { number: 4, label: 'Review' },
  { number: 5, label: 'Complete' },
]

export default function IndividualOnboardingPage() {
  const router = useRouter()
  const { user, isLoading, restoreSession } = useAuth()
  const toast = useToast()

  const [step, setStep] = useState(1)
  const [completedSteps, setCompletedSteps] = useState<number[]>([])
  const [initializing, setInitializing] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedNotice, setSavedNotice] = useState<string | null>(null)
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

  // Form state
  const [fullName, setFullName] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [gender, setGender] = useState<'MALE' | 'FEMALE' | 'NON_BINARY' | 'PREFER_NOT_TO_SAY' | ''>('')
  const [profilePictureUrl, setProfilePictureUrl] = useState('')
  const [country, setCountry] = useState('Nigeria')
  const [stateRegion, setStateRegion] = useState('')
  const [city, setCity] = useState('')
  const [residentialAddress, setResidentialAddress] = useState('')
  const [proofOfAddressType, setProofOfAddressType] = useState<ProofOfAddressType>('UTILITY_BILL')
  const [proofOfAddressDoc, setProofOfAddressDoc] = useState<UploadedOnboardingDocumentRef | null>(null)
  const [proofOfAddressMeterNumber, setProofOfAddressMeterNumber] = useState('')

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
    if (user.accountType !== 'INDIVIDUAL') {
      router.replace(user.onboardingRoute)
      return
    }

    let cancelled = false
    Promise.all([profileApi.getIndividualProfile(), onboardingApi.getProgress()])
      .then(([profile, progress]) => {
        if (cancelled) return
        const draft = progress.draftData ?? {}
        setFullName((draft.fullName as string) || profile.fullName || user.fullName)
        setPhoneNumber((draft.phoneNumber as string) || profile.phoneNumber || user.phoneNumber)
        setDateOfBirth((draft.dateOfBirth as string) || profile.dateOfBirth || '')
        setGender(
          ((draft.gender as typeof gender) || profile.gender || '') as typeof gender
        )
        setProfilePictureUrl(
          (draft.profilePictureUrl as string) || profile.profilePictureUrl || ''
        )
        setCountry((draft.country as string) || profile.country || 'Nigeria')
        setStateRegion((draft.state as string) || profile.state || '')
        setCity((draft.city as string) || profile.city || '')
        setResidentialAddress(
          (draft.residentialAddress as string) || profile.residentialAddress || ''
        )
        setProofOfAddressType(
          ((draft.proofOfAddressType as ProofOfAddressType) ||
            profile.proofOfAddressType ||
            'UTILITY_BILL') as ProofOfAddressType
        )
        setProofOfAddressDoc(
          (draft.proofOfAddressDoc as UploadedOnboardingDocumentRef | null) ||
            (profile.proofOfAddressUrl
              ? {
                  mediaId: 'existing',
                  documentType:
                    profile.proofOfAddressType === 'BANK_STATEMENT'
                      ? 'BANK_STATEMENT'
                      : 'UTILITY_BILL',
                  documentTitle: 'Uploaded Proof of Address',
                  fileUrl: profile.proofOfAddressUrl,
                  filename: 'Uploaded Proof of Address',
                }
              : null)
        )
        setProofOfAddressMeterNumber(
          (draft.proofOfAddressMeterNumber as string) || profile.proofOfAddressMeterNumber || ''
        )
        setStep(progress.onboardingStatus === 'COMPLETED' ? 5 : Math.min(progress.currentStep || 1, 5))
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

  function getDraftPayload() {
    return {
      fullName: fullName.trim(),
      phoneNumber: phoneNumber.trim(),
      dateOfBirth: dateOfBirth || null,
      gender: gender || null,
      profilePictureUrl: profilePictureUrl.trim() || null,
      country: country.trim(),
      state: stateRegion.trim(),
      city: city.trim(),
      residentialAddress: residentialAddress.trim(),
      proofOfAddressType,
      proofOfAddressDoc,
      proofOfAddressMeterNumber: proofOfAddressMeterNumber.trim() || null,
    }
  }

  function validateStep(current: number): string | null {
    if (current === 2) {
      if (fullName.trim().length < 2) return 'Enter your full legal name.'
      if (!dateOfBirth) return 'Enter your date of birth.'
    }
    if (current === 3) {
      if (phoneNumber.trim().length < 7) return 'Enter a valid phone number.'
      if (country.trim().length < 2) return 'Enter your country of residence.'
      if (stateRegion.trim().length < 2) return 'Select your state or region.'
      if (city.trim().length < 2) return 'Enter your city.'
      if (residentialAddress.trim().length < 5) return 'Enter your residential address.'
      if (proofOfAddressType === 'METER_NUMBER') {
        if (proofOfAddressMeterNumber.trim().length < 6)
          return 'Enter your electricity meter number as proof of address.'
      } else if (!proofOfAddressDoc) {
        return `Upload your ${proofOfAddressType === 'BANK_STATEMENT' ? 'bank statement' : 'utility bill'} as proof of address.`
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
        draftData: getDraftPayload(),
      })
      setCompletedSteps(nextCompleted)
      setStep(nextStep)
      if (showNotice) {
        setSavedNotice('Progress saved. You can safely continue now or resume later.')
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to save onboarding progress.')
    } finally {
      setSaving(false)
    }
  }

  async function handleNext() {
    const validationErr = validateStep(step)
    if (validationErr) {
      setError(validationErr)
      return
    }
    await saveDraft(Math.min(step + 1, 4))
  }

  async function handleSubmitOnboarding() {
    setSaving(true)
    setError(null)
    try {
      await profileApi.updateIndividualProfile({
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim(),
        dateOfBirth: dateOfBirth || null,
        gender: gender || null,
        profilePictureUrl: profilePictureUrl.trim() || null,
        country: country.trim(),
        state: stateRegion.trim(),
        city: city.trim(),
        residentialAddress: residentialAddress.trim(),
        proofOfAddressType,
        proofOfAddressUrl:
          proofOfAddressType === 'METER_NUMBER' ? null : (proofOfAddressDoc?.fileUrl ?? null),
        proofOfAddressMeterNumber:
          proofOfAddressType === 'METER_NUMBER' ? proofOfAddressMeterNumber.trim() : null,
      })
      const completion = await onboardingApi.complete()
      setProvisionedWallet(completion.wallet ?? null)
      await restoreSession()
      setCompletedSteps([1, 2, 3, 4, 5])
      setStep(5)
      toast.success('Individual onboarding completed and wallet initialized.')
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to complete onboarding.')
    } finally {
      setSaving(false)
    }
  }

  if (isLoading || initializing || !user) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#F8FAFC]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#031E49]">
          <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
          Loading individual onboarding...
        </div>
      </div>
    )
  }

  return (
    <OnboardingShell
      title="Individual Profile Onboarding"
      subtitle="Complete your personal profile to prepare your NexCheck identity account."
      steps={STEPS}
      currentStep={step}
      completedSteps={completedSteps}
    >
      {step === 1 && (
        <div className="space-y-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#031E49] text-[#00B16A]">
            <UserCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#031E49]">
              Welcome to NexCheck, {user.fullName}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Let us set up your Individual profile. Your progress is automatically saved after each
              step so you can pause and return at any time.
            </p>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
              <div className="text-xs font-bold text-[#031E49]">1. Personal Details</div>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Legal name, date of birth, gender, and optional avatar.
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
              <div className="text-xs font-bold text-[#031E49]">2. Contact & Address</div>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Verified phone number and residential address details.
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
              <div className="text-xs font-bold text-[#031E49]">3. Review & Confirm</div>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Verify accuracy and activate your NexCheck profile.
              </p>
            </div>
          </div>
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => void handleNext()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#031E49] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#061224] disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              Start Personal Onboarding
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#031E49]">Personal Profile Information</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Provide your personal details exactly as they appear on your government-issued ID.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ind-fullname" className="mb-1 block text-xs font-semibold text-[#061224]">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                id="ind-fullname"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="nex-input px-3 py-2"
                required
              />
            </div>

            <div>
              <label htmlFor="ind-dob" className="mb-1 block text-xs font-semibold text-[#061224]">
                Date of Birth <span className="text-red-500">*</span>
              </label>
              <input
                id="ind-dob"
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="nex-input px-3 py-2"
                required
              />
            </div>

            <div>
              <label htmlFor="ind-gender" className="mb-1 block text-xs font-semibold text-[#061224]">
                Gender
              </label>
              <select
                id="ind-gender"
                value={gender}
                onChange={(e) => setGender(e.target.value as typeof gender)}
                className="nex-input px-3 py-2"
              >
                <option value="">Select gender (optional)</option>
                <option value="FEMALE">Female</option>
                <option value="MALE">Male</option>
                <option value="NON_BINARY">Non-binary</option>
                <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <ImageUploadField
                id="ind-avatar"
                label="Profile Picture"
                purpose="PROFILE_PICTURE"
                value={profilePictureUrl}
                onChange={setProfilePictureUrl}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#031E49]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void saveDraft(2, true)}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#031E49]"
              >
                <Save className="h-3.5 w-3.5" />
                Save Draft
              </button>
              <button
                type="button"
                onClick={() => void handleNext()}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#031E49] px-4 py-2 text-xs font-bold text-white"
              >
                Save & Continue
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#031E49]">Contact & Residential Address</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Confirm your phone number and current residential address.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ind-phone" className="mb-1 block text-xs font-semibold text-[#061224]">
                Phone Number <span className="text-red-500">*</span>
              </label>
              <input
                id="ind-phone"
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="nex-input px-3 py-2"
                required
              />
            </div>

            <div>
              <label htmlFor="ind-country" className="mb-1 block text-xs font-semibold text-[#061224]">
                Country <span className="text-red-500">*</span>
              </label>
              <input
                id="ind-country"
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="nex-input px-3 py-2"
                required
              />
            </div>

            <div>
              <label htmlFor="ind-state" className="mb-1 block text-xs font-semibold text-[#061224]">
                State / Region <span className="text-red-500">*</span>
              </label>
              {country.trim().toLowerCase() === 'nigeria' ? (
                <select
                  id="ind-state"
                  value={stateRegion}
                  onChange={(e) => setStateRegion(e.target.value)}
                  className="nex-input bg-white px-3 py-2"
                  required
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
              ) : (
                <input
                  id="ind-state"
                  type="text"
                  placeholder="Enter state or region"
                  value={stateRegion}
                  onChange={(e) => setStateRegion(e.target.value)}
                  className="nex-input px-3 py-2"
                  required
                />
              )}
            </div>

            <div>
              <label htmlFor="ind-city" className="mb-1 block text-xs font-semibold text-[#061224]">
                City <span className="text-red-500">*</span>
              </label>
              <input
                id="ind-city"
                type="text"
                placeholder="e.g. Victoria Island"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="nex-input px-3 py-2"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="ind-address" className="mb-1 block text-xs font-semibold text-[#061224]">
                Residential Address <span className="text-red-500">*</span>
              </label>
              <input
                id="ind-address"
                type="text"
                placeholder="Street number and address"
                value={residentialAddress}
                onChange={(e) => setResidentialAddress(e.target.value)}
                className="nex-input px-3 py-2"
                required
              />
            </div>

            <div className="sm:col-span-2 space-y-3 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3.5">
              <div>
                <div className="text-xs font-bold text-[#031E49]">
                  Proof of Address <span className="text-red-500">*</span>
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
                  <label htmlFor="ind-meter" className="mb-1 block text-xs font-semibold text-[#061224]">
                    Electricity Meter Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="ind-meter"
                    type="text"
                    inputMode="numeric"
                    value={proofOfAddressMeterNumber}
                    onChange={(e) =>
                      setProofOfAddressMeterNumber(e.target.value.replace(/[^\dA-Za-z-]/g, ''))
                    }
                    placeholder="e.g. 45701150570"
                    className="nex-input bg-white px-3 py-2 font-mono"
                  />
                </div>
              ) : (
                <DocumentUploadField
                  id="ind-poa-doc"
                  label={
                    proofOfAddressType === 'BANK_STATEMENT'
                      ? 'Bank Statement (Last 3 Months)'
                      : 'Utility Bill (Last 3 Months)'
                  }
                  documentType={
                    proofOfAddressType === 'BANK_STATEMENT' ? 'BANK_STATEMENT' : 'UTILITY_BILL'
                  }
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
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void saveDraft(3, true)}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#031E49]"
              >
                <Save className="h-3.5 w-3.5" />
                Save Draft
              </button>
              <button
                type="button"
                onClick={() => void handleNext()}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#031E49] px-4 py-2 text-xs font-bold text-white"
              >
                Review Profile
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#031E49]">Review Your Individual Profile</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Verify all details before completing onboarding.
            </p>
          </div>

          <dl className="grid gap-3 rounded-lg border border-slate-200 bg-[#F8FAFC] p-4 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-slate-500">Full Name</dt>
              <dd className="font-semibold text-[#031E49]">{fullName}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Email Address</dt>
              <dd className="font-semibold text-[#031E49]">{user.email}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Phone Number</dt>
              <dd className="font-semibold text-[#031E49]">{phoneNumber}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Date of Birth</dt>
              <dd className="font-semibold text-[#031E49]">{dateOfBirth || '—'}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Gender</dt>
              <dd className="font-semibold text-[#031E49]">{gender || 'Not specified'}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Location</dt>
              <dd className="font-semibold text-[#031E49]">
                {[city, stateRegion, country].filter(Boolean).join(', ')}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Residential Address</dt>
              <dd className="font-semibold text-[#031E49]">{residentialAddress}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Proof of Address</dt>
              <dd className="font-semibold text-[#031E49]">
                {proofOfAddressType === 'METER_NUMBER'
                  ? `Meter No: ${proofOfAddressMeterNumber}`
                  : `${proofOfAddressType.replace(/_/g, ' ')} (${proofOfAddressDoc?.filename || 'Uploaded'})`}
              </dd>
            </div>
          </dl>

          <div className="flex items-center justify-between border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#031E49]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
            <button
              type="button"
              onClick={() => void handleSubmitOnboarding()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#00B16A] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#00995b] disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Completing Onboarding...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Complete Onboarding
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {step === 5 && (
        <div className="space-y-4 py-2">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#00B16A]/15 text-[#00B16A]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-lg font-bold text-[#031E49]">Individual Onboarding Complete</h2>
            <p className="mx-auto mt-1 max-w-md text-xs text-slate-600">
              Your personal NexCheck profile and wallet account have been set up. You can manage
              your identity, wallet, and security settings anytime.
            </p>
          </div>

          <NexCheckWalletCard initialWallet={provisionedWallet} compact />

          <div className="flex justify-center pt-1">
            <Link
              href="/dashboard/individual"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#031E49] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#061224]"
            >
              Open Individual Dashboard
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}
    </OnboardingShell>
  )
}
