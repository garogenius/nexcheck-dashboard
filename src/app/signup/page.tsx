import type { Metadata } from 'next'
import { SignupWizard } from '@/components/auth/signup-wizard'

export const metadata: Metadata = {
  title: 'Create Account',
}

export default function SignupPage() {
  return <SignupWizard />
}
