import type { Metadata } from 'next'

import NxibaClient from './NxibaClient'



export const metadata: Metadata = {

  title: 'Nxiba Clothing',

  description: 'Shop the Nxiba clothing range from Spargs — delivered or collected from Kokstad.',

}



export default function NxibaPage() {

  return <NxibaClient />

}

