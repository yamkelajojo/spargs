import type { Metadata } from 'next'
import RiderRegisterClient from './RiderRegisterClient'

export const metadata: Metadata = {
  title: 'Become a Rider — Canna Collective',
  description: 'Register as a Canna Collective delivery Rider.',
}

export default function RiderRegisterPage() {
  return <RiderRegisterClient />
}
