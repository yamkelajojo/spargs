import type { Metadata } from 'next'
import ForgotPasswordClient from './ForgotPasswordClient'

export const metadata: Metadata = {
  title: 'Forgot password — Canna Collective',
  description: 'Request a password reset link for your Canna Collective account.',
}

export default function ForgotPasswordPage() {
  return <ForgotPasswordClient />
}
