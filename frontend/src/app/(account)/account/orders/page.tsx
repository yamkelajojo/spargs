import type { Metadata } from 'next'
import OrdersClient from './OrdersClient'

export const metadata: Metadata = {
  title: 'My Orders — Canna Collective',
  description: 'View your Canna Collective order history.',
}

export default function OrdersPage() {
  return <OrdersClient />
}
