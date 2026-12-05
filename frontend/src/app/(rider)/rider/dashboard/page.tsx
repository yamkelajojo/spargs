import type { Metadata } from 'next'
import RiderDashboardClient from './RiderDashboardClient'

export const metadata: Metadata = {
  title: 'Rider Dashboard — Canna Collective',
  description: 'Canna Collective Rider delivery dashboard.',
}

export default function RiderDashboardPage() {
  return <RiderDashboardClient />
}
