import type { Metadata } from 'next'
import './globals.css'
import { inter } from './fonts/inter/inter'
import { handlee } from './fonts/handlee/handlee'
import { fraunces } from './fonts/fraunces/fraunces'
import { Providers } from '@/lib/providers'
import { NavigationProgress } from '@/components/NavigationProgress'
import Header from '@/components/Header'

export const metadata: Metadata = {
  title: 'Canna Collective — A private members’ collective',
  description: 'An adults-only members’ collective in Durban. Membership is free; age is verified when you join.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`font-sans ${inter.variable} ${handlee.variable} ${fraunces.variable} bg-surface text-foreground`}>
        <NavigationProgress />
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  )
}
