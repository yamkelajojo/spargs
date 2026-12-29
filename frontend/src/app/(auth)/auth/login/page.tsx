import { Suspense } from 'react'

import type { Metadata } from 'next'

import LoginClient from './LoginClient'



export const metadata: Metadata = {

  title: 'Login — Spargs',

  description: 'Log in to your Spargs account.',

}



export default function LoginPage() {

  return (

    <Suspense>

      <LoginClient />

    </Suspense>

  )

}

