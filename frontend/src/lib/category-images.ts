import type { Category } from '@/types'

/**
 * Aisle photography for the category cards.
 * Self-hosted under `public/images/categories/` (originally the Checkstar
 * home-page reference photos from Pexels) so no external hotlink is needed.
 */
export const categoryImages: Record<string, string> = {
  'fruits-vegetables': '/images/categories/fruits-vegetables.jpeg',
  'meat-poultry': '/images/categories/meat-poultry.jpeg',
  bakery: '/images/categories/bakery.jpeg',
  'dairy-eggs': '/images/categories/dairy-eggs.jpeg',
  beverages: '/images/categories/beverages.jpeg',
  'snacks-treats': '/images/categories/snacks-treats.png',
  'pantry-staples': '/images/categories/pantry-staples.jpeg',
  'frozen-foods': '/images/categories/frozen-foods.jpeg',
  household: '/images/categories/household.jpeg',
  'baby-toddler': '/images/categories/baby-toddler.jpeg',
  'health-beauty': '/images/categories/health-beauty.jpeg',
  'pet-supplies': '/images/categories/pet-supplies.jpeg',
  'ready-meals-deli': '/images/categories/ready-meals-deli.jpeg',
  'stationery-school': '/images/categories/stationery-school.jpeg',
}

const aisleNames = [
  ['Fruits & Vegetables', 'fruits-vegetables', '🥬'],
  ['Meat & Poultry', 'meat-poultry', '🍗'],
  ['Bakery', 'bakery', '🍞'],
  ['Dairy & Eggs', 'dairy-eggs', '🥛'],
  ['Beverages', 'beverages', '🥤'],
  ['Snacks & Treats', 'snacks-treats', '🍿'],
  ['Pantry Staples', 'pantry-staples', '🧺'],
  ['Frozen Foods', 'frozen-foods', '❄️'],
  ['Household', 'household', '🧽'],
  ['Baby & Toddler', 'baby-toddler', '🍼'],
  ['Health & Beauty', 'health-beauty', '🧴'],
  ['Pet Supplies', 'pet-supplies', '🐾'],
  ['Ready Meals & Deli', 'ready-meals-deli', '🥗'],
  ['Stationery & School', 'stationery-school', '✏️'],
] as const

export const spargsAisles: Category[] = aisleNames.map(([name, slug, icon], index) => ({
  id: index + 1,
  name,
  slug,
  description: null,
  image: categoryImages[slug],
  icon,
  sort_order: index + 1,
}))
