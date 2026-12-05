import type { Metadata } from 'next'
import AboutClient from './AboutClient'

export const metadata: Metadata = {
  title: 'About — Canna Collective',
  description: 'Learn about Canna Collective — our story, values, and team in Durban, South Africa.',
}

export default function AboutPage() {
  return <AboutClient />
}
