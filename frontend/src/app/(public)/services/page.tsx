import type { Metadata } from 'next'

import ServicesClient from './ServicesClient'



export const metadata: Metadata = {

  title: 'Spargs Services',

  description: 'Explore Spargs Supermarket, Fuel Forecourt and Nxiba Clothing.',

}



export default function ServicesPage() {

  return <ServicesClient />

}

