import type { Metadata } from 'next'
import ProductsClient from './ProductsClient'

export const metadata: Metadata = { title: 'Products | Canna Collective Admin', description: 'Manage products' }

export default function ProductsPage() {
  return <ProductsClient />
}
