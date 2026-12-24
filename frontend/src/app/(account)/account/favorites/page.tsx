import type { Metadata } from 'next'
import FavoritesClient from './FavoritesClient'
export const metadata: Metadata = { title: 'Favorites | Spargs', description: 'Your favorite products' }
export default function FavoritesPage() {
  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      <FavoritesClient />
    </main>
  )
}
