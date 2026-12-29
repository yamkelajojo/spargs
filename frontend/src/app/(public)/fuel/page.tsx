import type { Metadata } from 'next'

import FuelClient from './FuelClient'



export const metadata: Metadata = {

  title: 'Spargs Fuel',

  description: 'Fuel grades, paraffin and forecourt prices at Spargs Fuel Kokstad.',

}



export default function FuelPage() {

  return <FuelClient />

}

