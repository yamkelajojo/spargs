import type { Metadata } from 'next'
import StoresClient from './StoresClient'

export const metadata: Metadata = {
  title: 'Spargs Stores',
  description: 'Find Spargs stores in Kokstad and the Eastern Cape.',
}

export default function StoresPage() {
  return <StoresClient />
}
