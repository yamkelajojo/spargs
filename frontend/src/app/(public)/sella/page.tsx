import type { Metadata } from 'next'
import SellaClient from './SellaClient'

export const metadata: Metadata = {
  title: 'Spargs Sella',
  description: 'Beer, wine, spirits, cider and liqueurs from Spargs Sella. 18+ only.',
}

export default function SellaPage() {
  return <SellaClient />
}
