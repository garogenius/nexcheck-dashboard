import { ProtectedOnboardingView } from '@/components/auth/protected-onboarding-view'

export default function IndividualOnboardingPage() {
  return (
    <ProtectedOnboardingView
      expectedAccountType="INDIVIDUAL"
      title="Individual Onboarding"
      subtitle="Your personal NexCheck account is authenticated and ready for identity verification onboarding."
      nextSteps={[
        'Complete Government ID verification (NIN / BVN / Passport)',
        'Complete 3D passive liveness verification',
        'Activate your reusable NexPass verified credential',
      ]}
    />
  )
}
