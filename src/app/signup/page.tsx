import type { Metadata } from 'next'
import { AuthSplitShell } from '@/components/auth/auth-split-shell'
import { SignupForm } from '@/components/auth/signup-form'

export const metadata: Metadata = {
  title: 'Create Account',
}

export default function SignupPage() {
  return (
    <AuthSplitShell
      topRightPrompt="Already have an account?"
      topRightLinkLabel="Sign In"
      topRightHref="/login"
    >
      <SignupForm />
    </AuthSplitShell>
  )
}
