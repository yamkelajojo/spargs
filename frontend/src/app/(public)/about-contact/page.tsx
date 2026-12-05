import type { Metadata } from 'next'
import AboutContactClient from './AboutContactClient'

export const metadata: Metadata = {
  title: 'About — Canna Collective',
  description: 'Learn about Canna Collective — our story, values, and how to contact us in Durban, South Africa.',
}

export default function AboutContactPage() {
  return <AboutContactClient />
}