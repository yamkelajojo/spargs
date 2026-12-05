import type { Metadata } from 'next'
import CareersClient from './CareersClient'

export const metadata: Metadata = {
  title: 'Careers — Canna Collective',
  description: 'Join the Canna Collective team — view current job openings in Durban.',
}

export default function CareersPage() {
  return <CareersClient />
}
