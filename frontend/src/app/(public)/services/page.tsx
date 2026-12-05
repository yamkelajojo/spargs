import type { Metadata } from 'next'
import ServicesClient from './ServicesClient'

export const metadata: Metadata = {
  title: 'Services — Canna Collective',
  description: 'Learn about Canna Collective services including grocery delivery, in-store shopping, and more.',
}

export default function ServicesPage() {
  return <ServicesClient />
}
