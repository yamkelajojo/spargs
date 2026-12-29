import { Suspense } from 'react'

import type { Metadata } from 'next'

import ResetPasswordClient from './ResetPasswordClient'



export const metadata: Metadata = {

  title: 'Reset password — Spargs',

  description: 'Choose a new password for your Spargs account.',

}



export default function ResetPasswordPage() {

  return (

    <Suspense>

      <ResetPasswordClient />

    </Suspense>

  )

}

