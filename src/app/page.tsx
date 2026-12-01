'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { assetUrl } from '@/lib/assets'

export default function HomePage() {
  const router = useRouter()
  const { user, isLoading } = useAuth()

  useEffect(() => {
    if (isLoading) return
    if (user) {
      router.replace(user.onboardingRoute || '/onboarding/individual')
    } else {
      router.replace('/login')
    }
  }, [isLoading, user, router])

  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 bg-[#F8FAFC]">
      <img
        src={assetUrl('/brand/nexcheck-logo-light.png')}
        alt="NexCheck"
        className="h-9 w-auto object-contain"
      />
      <div className="flex items-center gap-2 text-xs font-semibold text-[#031E49]">
        <Loader2 className="h-4 w-4 animate-spin text-[#00B16A]" />
        Restoring your secure session...
      </div>
    </main>
  )
}
