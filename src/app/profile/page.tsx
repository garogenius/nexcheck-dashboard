'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { AlertCircle, CheckCircle2, Loader2, Save, ShieldCheck, User } from 'lucide-react'
import { CustomerShell } from '@/components/layout/customer-shell'
import { useAuth } from '@/context/auth-context'
import { ApiClientError, profileApi } from '@/lib/api'
import type { IndividualProfileData } from '@/lib/types'

export default function IndividualProfilePage() {
  const { user, restoreSession } = useAuth()
  const [profile, setProfile] = useState<IndividualProfileData | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [fullName, setFullName] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [profilePictureUrl, setProfilePictureUrl] = useState('')
  const [country, setCountry] = useState('')
  const [stateRegion, setStateRegion] = useState('')
  const [city, setCity] = useState('')
  const [residentialAddress, setResidentialAddress] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [gender, setGender] = useState<
    'MALE' | 'FEMALE' | 'NON_BINARY' | 'PREFER_NOT_TO_SAY' | ''
  >('')

  useEffect(() => {
    if (!user || user.isInternalAdmin) return
    let cancelled = false
    profileApi
      .getIndividualProfile()
      .then((data) => {
        if (cancelled) return
        setProfile(data)
        setFullName(data.fullName)
        setPhoneNumber(data.phoneNumber)
        setProfilePictureUrl(data.profilePictureUrl ?? '')
        setCountry(data.country ?? '')
        setStateRegion(data.state ?? '')
        setCity(data.city ?? '')
        setResidentialAddress(data.residentialAddress ?? '')
        setDateOfBirth(data.dateOfBirth ?? '')
        setGender(data.gender ?? '')
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiClientError ? err.message : 'Unable to load individual profile.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [user])

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    setError(null)
    setSuccess(null)
    try {
      const updated = await profileApi.updateIndividualProfile({
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim(),
        profilePictureUrl: profilePictureUrl.trim() || null,
        country: country.trim() || null,
        state: stateRegion.trim() || null,
        city: city.trim() || null,
        residentialAddress: residentialAddress.trim() || null,
        dateOfBirth: dateOfBirth || null,
        gender: gender || null,
      })
      setProfile(updated)
      await restoreSession()
      setSuccess('Your individual profile has been updated.')
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to save profile updates.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <CustomerShell
      title="Individual Profile"
      subtitle="Manage your personal identity information associated with your NexCheck login account."
    >
      {loading ? (
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-6 text-xs text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
          Loading profile information...
        </div>
      ) : (
        <div className="space-y-4">
          {/* Profile Completion & Account Status Summary */}
          <section className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
            <div>
              <div className="text-[11px] font-medium text-slate-500">Profile Completion</div>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-base font-bold text-[#031E49]">
                  {profile?.completionPercentage ?? 0}%
                </span>
                <span className="text-xs text-slate-500">
                  {profile?.isComplete ? 'Complete' : 'Incomplete'}
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-[#00B16A] transition-all"
                  style={{ width: `${profile?.completionPercentage ?? 0}%` }}
                />
              </div>
            </div>

            <div>
              <div className="text-[11px] font-medium text-slate-500">Account Status</div>
              <div className="mt-1 text-sm font-bold text-[#031E49]">
                {profile?.accountStatus ?? user?.accountStatus}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                Account Type: {user?.accountType?.replace(/_/g, ' ') ?? 'Unassigned'}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-medium text-slate-500">Security Posture</div>
              <div className="mt-1 flex items-center gap-1.5 text-sm font-bold text-[#031E49]">
                <ShieldCheck className="h-4 w-4 text-[#00B16A]" />
                {user?.twoFactorEnabled ? '2FA Enabled' : 'Email Verified'}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">{user?.email}</div>
            </div>
          </section>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-start gap-2 rounded-lg border border-[#00B16A]/30 bg-[#00B16A]/10 px-3 py-2 text-xs font-medium text-[#031E49]">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00B16A]" />
              <span>{success}</span>
            </div>
          )}

          <form
            onSubmit={handleSave}
            className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
          >
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              {profilePictureUrl ? (
                <img
                  src={profilePictureUrl}
                  alt={fullName}
                  className="h-11 w-11 rounded-full border border-slate-200 object-cover"
                />
              ) : (
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#031E49] text-white">
                  <User className="h-5 w-5" />
                </div>
              )}
              <div>
                <h2 className="text-sm font-bold text-[#031E49]">Personal Information</h2>
                <p className="text-[11px] text-slate-500">
                  Your login email ({profile?.email}) is verified and read-only.
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="prof-name" className="mb-1 block text-xs font-semibold text-[#061224]">
                  Full Name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="nex-input px-3 py-2"
                  required
                />
              </div>

              <div>
                <label htmlFor="prof-email" className="mb-1 block text-xs font-semibold text-[#061224]">
                  Email Address
                </label>
                <input
                  id="prof-email"
                  type="email"
                  value={profile?.email ?? ''}
                  disabled
                  className="nex-input bg-slate-50 px-3 py-2 text-slate-500"
                />
              </div>

              <div>
                <label htmlFor="prof-phone" className="mb-1 block text-xs font-semibold text-[#061224]">
                  Phone Number
                </label>
                <input
                  id="prof-phone"
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="nex-input px-3 py-2"
                  required
                />
              </div>

              <div>
                <label htmlFor="prof-dob" className="mb-1 block text-xs font-semibold text-[#061224]">
                  Date of Birth
                </label>
                <input
                  id="prof-dob"
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="nex-input px-3 py-2"
                />
              </div>

              <div>
                <label htmlFor="prof-gender" className="mb-1 block text-xs font-semibold text-[#061224]">
                  Gender
                </label>
                <select
                  id="prof-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as typeof gender)}
                  className="nex-input px-3 py-2"
                >
                  <option value="">Not specified</option>
                  <option value="FEMALE">Female</option>
                  <option value="MALE">Male</option>
                  <option value="NON_BINARY">Non-binary</option>
                  <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
                </select>
              </div>

              <div>
                <label htmlFor="prof-pic" className="mb-1 block text-xs font-semibold text-[#061224]">
                  Profile Picture URL
                </label>
                <input
                  id="prof-pic"
                  type="url"
                  value={profilePictureUrl}
                  onChange={(e) => setProfilePictureUrl(e.target.value)}
                  placeholder="https://example.com/avatar.png"
                  className="nex-input px-3 py-2"
                />
              </div>

              <div>
                <label htmlFor="prof-country" className="mb-1 block text-xs font-semibold text-[#061224]">
                  Country
                </label>
                <input
                  id="prof-country"
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="nex-input px-3 py-2"
                />
              </div>

              <div>
                <label htmlFor="prof-state" className="mb-1 block text-xs font-semibold text-[#061224]">
                  State / Region
                </label>
                <input
                  id="prof-state"
                  type="text"
                  value={stateRegion}
                  onChange={(e) => setStateRegion(e.target.value)}
                  className="nex-input px-3 py-2"
                />
              </div>

              <div>
                <label htmlFor="prof-city" className="mb-1 block text-xs font-semibold text-[#061224]">
                  City
                </label>
                <input
                  id="prof-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="nex-input px-3 py-2"
                />
              </div>

              <div>
                <label htmlFor="prof-addr" className="mb-1 block text-xs font-semibold text-[#061224]">
                  Residential Address
                </label>
                <input
                  id="prof-addr"
                  type="text"
                  value={residentialAddress}
                  onChange={(e) => setResidentialAddress(e.target.value)}
                  className="nex-input px-3 py-2"
                />
              </div>
            </div>

            <div className="flex justify-end border-t border-slate-100 pt-3">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#031E49] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#061224] disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Saving Changes...
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5" />
                    Save Profile
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </CustomerShell>
  )
}
