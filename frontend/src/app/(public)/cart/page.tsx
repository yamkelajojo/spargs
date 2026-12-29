import type { Metadata } from 'next'

import CartClient from './CartClient'



export const metadata: Metadata = {

  title: 'Cart — Spargs',

  description: 'View and edit your Spargs shopping cart.',

}



export default function CartPage() {

  return <CartClient />

}

