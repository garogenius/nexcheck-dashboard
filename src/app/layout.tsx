import type { Metadata, Viewport } from 'next'
import { AuthProvider } from '@/context/auth-context'
import { ToastProvider } from '@/context/toast-context'
import { assetUrl } from '@/lib/assets'
import './globals.css'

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
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[#F5F7FB] text-[#061224] antialiased">
        <ToastProvider>
          <AuthProvider>{children}</AuthProvider>
        </ToastProvider>
      </body>
    </html>
  )
}
