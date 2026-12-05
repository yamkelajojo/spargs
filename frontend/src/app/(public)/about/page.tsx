import type { Metadata } from 'next'
import AboutClient from './AboutClient'

export const metadata: Metadata = {
  title: 'About Spargs',
  description: 'Meet Spargs: supermarket, 24-hour Express, Fuel Forecourt and Nxiba Clothing for Kokstad and the Eastern Cape.',
}

export default function AboutPage() {
  return <AboutClient />
}
