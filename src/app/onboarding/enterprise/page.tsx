import { ProtectedOnboardingView } from '@/components/auth/protected-onboarding-view'

export default function EnterpriseOnboardingPage() {
  return (
    <ProtectedOnboardingView
      expectedAccountType="BANKING_ENTERPRISE"
      title="Banking / Enterprise Onboarding"
      subtitle="Your institutional administrator account is verified with mandatory TOTP two-factor authentication."
      nextSteps={[
        'Submit banking & CBN institutional compliance documentation',
        'Configure IP allowlists, HMAC-SHA256 signing & team RBAC roles',
        'Activate Idempotency Guard, Fraud Shield, and Consortium Alerts',
      ]}
    />
  )
}
