import type { Metadata } from 'next'
import CartClient from './CartClient'

export const metadata: Metadata = {
  title: 'Cart — Canna Collective',
  description: 'View and edit your Canna Collective shopping cart.',
}

export default function CartPage() {
  return <CartClient />
}
