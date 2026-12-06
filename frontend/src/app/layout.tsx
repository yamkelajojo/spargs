import type { Metadata, Viewport } from 'next'
import './globals.css'
import { inter } from './fonts/inter/inter'
import { Providers } from '@/lib/providers'
import { NavigationProgress } from '@/components/NavigationProgress'
import Header from '@/components/Header'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://spargs.co.za'),
  applicationName: 'Spargs',
  title: { default: 'Spargs', template: '%s · Spargs' },
  description: 'Groceries, 24-hour SPAR Express, Nxiba clothing and Spargs Fuel from your local Eastern Cape and KZN stores.',
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'Spargs' },
}

export const viewport: Viewport = {
  themeColor: '#002B5C',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`font-sans ${inter.variable} bg-surface text-foreground`}>
        <NavigationProgress />
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  )
}
