import type { Metadata } from 'next'

import RiderRegisterClient from './RiderRegisterClient'



export const metadata: Metadata = {

  title: 'Become a Rider — Spargs',

  description: 'Register as a Spargs delivery Rider.',

}



export default function RiderRegisterPage() {

  return <RiderRegisterClient />

}

