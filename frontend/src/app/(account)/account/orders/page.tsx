import type { Metadata } from 'next'
import OrdersClient from './OrdersClient'

export const metadata: Metadata = {
  title: 'My Orders — Spargs',
  description: 'View your Spargs order history.',
}

export default function OrdersPage() {
  return (
    <main className="max-w-4xl mx-auto px-4 py-16">
      <OrdersClient />
    </main>
  )
}
