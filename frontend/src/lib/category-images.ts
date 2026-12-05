import type { Category } from '@/types'

/** Local shelf photography used for aisle cards until a category image is uploaded. */
export const categoryImages: Record<string, string> = {
  'fruits-vegetables': '/images/products/fruits-vegetables/bananas-1-2kg.webp',
  'meat-poultry': '/images/products/meat-poultry/beef-mince-per-kg.webp',
  bakery: '/images/products/bakery/albany-superior-brown-bread-700g.webp',
  'dairy-eggs': '/images/products/dairy-eggs/checkers-housebrand-fresh-full-cream-milk-2l.webp',
  beverages: '/images/products/beverages/aquell-sparkling-natural-spring-water-bottle-500ml.webp',
  'snacks-treats': '/images/products/snacks-treats/pringles-sour-cream-and-onion-flavoured-chips-100g.webp',
  'pantry-staples': '/images/products/pantry-staples/health-connection-wholefoods-almond-flour-300g.webp',
  'frozen-foods': '/images/products/frozen-foods/cape-point-frozen-hake-fillets-with-skin-800g.webp',
  household: '/images/products/household/checkers-housebrand-aluminium-foil-5m.webp',
  'baby-toddler': '/images/products/baby-toddler/purity-butternut-and-peas-vegetable-puree-7-months-110ml.webp',
  'health-beauty': '/images/products/health-beauty/elastoplast-assorted-water-resistant-plasters-20-pack.webp',
  'pet-supplies': '/images/products/pet-supplies/whiskas-dry-cat-food-ocean-fish-and-meat-nuggets-1kg.webp',
  'ready-meals-deli': '/images/products/ready-meals-deli/gourmade-cottage-pie-350g.webp',
  'stationery-school': '/images/products/stationery-school/scholar-a4-1-quire-feint-and-margin-hardcover-counter-book-96.webp',
}

/**
 * Brand-aligned accent for each category tile. Kept in sync with
 * CategoryGrid's visual design.
 */
export const categoryAccents: Record<string, string> = {
  'fruits-vegetables': '#0D9488',
  'meat-poultry': '#C4510F',
  bakery: '#F37021',
  'dairy-eggs': '#00468B',
  beverages: '#002B5C',
  'snacks-treats': '#FF8538',
  'pantry-staples': '#1E5FA8',
  'frozen-foods': '#A8C5DF',
  household: '#00468B',
  'baby-toddler': '#FF8538',
  'health-beauty': '#0D9488',
  'pet-supplies': '#C4510F',
  'ready-meals-deli': '#F37021',
  'stationery-school': '#002B5C',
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
