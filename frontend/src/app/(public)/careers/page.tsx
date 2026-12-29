import type { Metadata } from 'next'

import CareersClient from './CareersClient'



export const metadata: Metadata = {

  title: 'Careers — Spargs',

  description: 'Join the Spargs team — view current job openings in Kokstad.',

}



export default function CareersPage() {

  return <CareersClient />

}

