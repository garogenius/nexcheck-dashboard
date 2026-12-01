import type { Metadata, Viewport } from 'next'
import { Inter, Plus_Jakarta_Sans } from 'next/font/google'
import { AuthProvider } from '@/context/auth-context'
import { assetUrl } from '@/lib/assets'
import './globals.css'

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
})

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    default: 'NexCheck | Secure Identity. Trusted Transactions.',
    template: '%s | NexCheck',
  },
  description:
    'Enterprise identity verification, banking directory, idempotency protection, and transaction security portal by Nohhby Technologies Limited.',
  icons: {
    icon: [
      { url: assetUrl('/favicon.ico'), sizes: 'any' },
      { url: assetUrl('/brand/nexcheck-icon.png'), type: 'image/png' },
    ],
    apple: assetUrl('/brand/nexcheck-icon-dark.png'),
  },
}

export const viewport: Viewport = {
  themeColor: '#031E49',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${plusJakartaSans.variable} ${inter.variable}`}>
      <body className="bg-white text-[#061224] antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  )
}
