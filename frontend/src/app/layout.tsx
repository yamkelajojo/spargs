import type { Metadata } from 'next'
import './globals.css'
import { inter } from './fonts/inter/inter'
import { Providers } from '@/lib/providers'
import { NavigationProgress } from '@/components/NavigationProgress'
import Header from '@/components/Header'

export const metadata: Metadata = {
  title: { default: 'Spargs', template: '%s · Spargs' },
  description: 'Groceries, 24-hour SPAR Express, Nxiba clothing and Spargs Fuel (Petrol, Diesel, Paraffin) from your local Eastern Cape and KZN stores.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`font-sans ${inter.variable} bg-paper text-midnight`}>
        <NavigationProgress />
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  )
}
