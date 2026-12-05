/**
 * Fallback images for categories when the backend category has no image.
 * Local packshots from the Canna Collective members' range (verified to
 * exist under backend/public/ so next/image optimises them).
 */
export const categoryImages: Record<string, string> = {
  'edibles': '/products/edibles/sodaze-watermelon-gummies/Sodaze-Watermelon-Gummies-watermelon.webp',
  'beverages': '/products/beverages/sodaze-berry-haze-soda/sodaze-berry-haze-soda-can-bg-colored.webp',
  'oils-tinctures': '/products/oils-tinctures/taste-of-cannabis-relax-cbd-oil/taste-of-cannabis-spray-bottle-and-box-300mg.jpg',
}

/**
 * Brand-aligned accent for each category tile. Kept in sync with
 * CategoryGrid's visual design.
 */
export const categoryAccents: Record<string, string> = {
  'edibles': '#8A5B22',
  'beverages': '#254B3B',
  'oils-tinctures': '#1B3A2D',
}
