import type { Metadata } from 'next'
import ContactClient from './ContactClient'

export const metadata: Metadata = {
  title: 'Contact Us — Canna Collective',
  description: 'Get in touch with Canna Collective — we would love to hear from you.',
}

export default function ContactPage() {
  return <ContactClient />
}
