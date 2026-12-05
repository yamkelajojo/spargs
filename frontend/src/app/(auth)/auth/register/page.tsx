import type { Metadata } from 'next'

import RegisterClientGate from './RegisterClientGate'

export const metadata: Metadata = {
  title: 'Register — Canna Collective',
  description: 'Create a Canna Collective customer account.',
}

export default function RegisterPage() {
  return <RegisterClientGate />
}
