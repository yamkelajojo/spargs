import type { Metadata } from 'next'
import StoresClient from './StoresClient'

export const metadata: Metadata = {
  title: 'Our Stores — Canna Collective',
  description: 'Find a Canna Collective store near you in Durban.',
}

export default function StoresPage() {
  return <StoresClient />
}
