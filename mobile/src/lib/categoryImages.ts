/**
 * Aisle photography for the home category cards.
 * Self-hosted under `mobile/assets/images/categories/` (originally the
 * Checkstar home-page reference photos from Pexels) so the app never
 * hotlinks an external image host. Values are Metro asset ids.
 */
export const categoryImages: Record<string, number> = {
  'fruits-vegetables': require('../../assets/images/categories/fruits-vegetables.jpeg'),
  'meat-poultry': require('../../assets/images/categories/meat-poultry.jpeg'),
  'bakery': require('../../assets/images/categories/bakery.jpeg'),
  'dairy-eggs': require('../../assets/images/categories/dairy-eggs.jpeg'),
  'beverages': require('../../assets/images/categories/beverages.jpeg'),
  'snacks-treats': require('../../assets/images/categories/snacks-treats.png'),
  'pantry-staples': require('../../assets/images/categories/pantry-staples.jpeg'),
  'frozen-foods': require('../../assets/images/categories/frozen-foods.jpeg'),
  'household': require('../../assets/images/categories/household.jpeg'),
  'baby-toddler': require('../../assets/images/categories/baby-toddler.jpeg'),
  'health-beauty': require('../../assets/images/categories/health-beauty.jpeg'),
  'pet-supplies': require('../../assets/images/categories/pet-supplies.jpeg'),
  'ready-meals-deli': require('../../assets/images/categories/ready-meals-deli.jpeg'),
  'stationery-school': require('../../assets/images/categories/stationery-school.jpeg'),
};
