import type { Metadata } from 'next'
import { AuthSplitShell } from '@/components/auth/auth-split-shell'
import { LoginForm } from '@/components/auth/login-form'

export const metadata: Metadata = {
  title: 'Sign In',
}

export default function LoginPage() {
  return (
    <AuthSplitShell
      topRightPrompt="Don't have an account?"
      topRightLinkLabel="Create Account"
      topRightHref="/signup"
    >
      <LoginForm />
    </AuthSplitShell>
  )
}
