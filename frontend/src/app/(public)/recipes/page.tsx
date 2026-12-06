import type { Metadata } from 'next'
import RecipesClient from './RecipesClient'

export const metadata: Metadata = {
  title: 'Recipes — Spargs',
  description: 'Browse our collection of recipes made with Spargs ingredients.',
}

export default function RecipesPage() {
  return <RecipesClient />
}
