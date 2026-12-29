import type { Metadata, Viewport } from 'next'

import './globals.css'

// Banner engine typography (latin subsets only so the rest of the site pays nothing)

import '@fontsource/poppins/latin-400.css'

import '@fontsource/poppins/latin-500.css'

import '@fontsource/poppins/latin-600.css'

import '@fontsource/poppins/latin-700.css'

import '@fontsource/poppins/latin-800.css'

import '@fontsource/poppins/latin-900.css'

import '@fontsource/archivo/latin-500.css'

import '@fontsource/archivo/latin-600.css'

import '@fontsource/archivo/latin-700.css'

import '@fontsource/archivo/latin-800.css'

import '@fontsource/archivo/latin-900.css'

import '@fontsource/anton/latin-400.css'

import '@fontsource/caveat/latin-400.css'

import '@fontsource/playfair-display/latin-500.css'

import '@fontsource/playfair-display/latin-700.css'

import '@fontsource/playfair-display/latin-900.css'

import '@fontsource/ibm-plex-mono/latin-400.css'

import '@fontsource/ibm-plex-mono/latin-600.css'

import '@fontsource/ibm-plex-mono/latin-700.css'

import '@fontsource-variable/fraunces/index.css'

import '@fontsource-variable/syne/index.css'

import '@fontsource-variable/space-grotesk/index.css'

import { inter } from './fonts/inter/inter'

import { Providers } from '@/lib/providers'

import { NavigationProgress } from '@/components/NavigationProgress'

import Header from '@/components/Header'



export const metadata: Metadata = {

  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://spargs.co.za'),

  applicationName: 'Spargs',

  icons: { icon: [{ url: '/spargs-mark-v2.svg', type: 'image/svg+xml' }] },

  title: { default: 'Spargs', template: '%s · Spargs' },

  description: 'Groceries, Nxiba clothing and Spargs Fuel from your local Eastern Cape and KZN stores.',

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

