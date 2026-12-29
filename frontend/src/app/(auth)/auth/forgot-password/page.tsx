import type { Metadata } from 'next'

import ForgotPasswordClient from './ForgotPasswordClient'



export const metadata: Metadata = {

  title: 'Forgot password — Spargs',

  description: 'Request a password reset link for your Spargs account.',

}



export default function ForgotPasswordPage() {

  return <ForgotPasswordClient />

}

