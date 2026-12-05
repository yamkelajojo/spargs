import type { Metadata } from 'next'
import RecipesClient from './RecipesClient'

export const metadata: Metadata = {
  title: 'Recipes — Canna Collective',
  description: 'Browse our collection of recipes made with Canna Collective ingredients.',
}

export default function RecipesPage() {
  return <RecipesClient />
}
