import type { Metadata } from 'next'



import RegisterClientGate from './RegisterClientGate'



export const metadata: Metadata = {

  title: 'Register — Spargs',

  description: 'Create a Spargs customer account.',

}



export default function RegisterPage() {

  return <RegisterClientGate />

}

