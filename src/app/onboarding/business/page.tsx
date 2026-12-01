import { ProtectedOnboardingView } from '@/components/auth/protected-onboarding-view'

export default function BusinessOnboardingPage() {
  return (
    <ProtectedOnboardingView
      expectedAccountType="BUSINESS_CORPORATE"
      title="Business / Corporate Onboarding"
      subtitle="Your corporate administrator account is verified and ready for business profile & KYB onboarding."
      nextSteps={[
        'Create and manage one or more corporate business profiles',
        'Submit CAC & Tax ID KYB compliance verification',
        'Configure Sandbox and Production scoped API keys',
      ]}
    />
  )
}
