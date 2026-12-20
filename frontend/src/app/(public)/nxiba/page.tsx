import type { Metadata } from 'next'
import NxibaClient from './NxibaClient'

export const metadata: Metadata = {
  title: 'Nxiba Clothing',
  description: 'Shop the Nxiba clothing range from Spargs — click & collect at Kokstad.',
}

export default function NxibaPage() {
  return <NxibaClient />
}
