<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use App\Models\Store;
use App\Models\StoreProduct;
use Illuminate\Database\Seeder;

/**
 * Seeds the 12 photographed products from `assets/images/products/`;
 * the range is defined here so images, prices, units and tags stay in one
 * place and match the live shelf.
 *
 * Images live under `backend/public/products/<category-slug>/<product-slug>/`
 * so MediaService's on-disk verification passes for every seeded product.
 */
class ProductSeeder extends Seeder
{
    /** @var array<string, array{name: string, unit: string, price: float, sale_price: float|null, tags: string[], featured: bool, image: string, description: string|null}> */
    private const PRODUCTS = [
        'cannalicious-choc-chip-cookies-100mg' => [
            'name' => 'Cannalicious Choc Chip Cookies',
            'unit' => '100 g (10 cookies)',
            'price' => 150.00,
            'sale_price' => null,
            'tags' => ['edibles', 'cookies', 'cbd', '10mg-per-cookie', 'members-only'],
            'featured' => true,
            'image' => 'cannalicious-cookies-choc-chip-100g-10mg.webp',
            'description' => 'Gluten-free chocolate chip cookies infused with 10mg of full-spectrum cannabinoids per cookie. Canna Collective members only.',
        ],
        'cannalicious-choc-chip-cookies-20mg' => [
            'name' => 'Cannalicious Choc Chip Cookies 20mg',
            'unit' => '3 cookies',
            'price' => 100.00,
            'sale_price' => null,
            'tags' => ['edibles', 'cookies', '20mg-per-cookie', 'members-only'],
            'featured' => false,
            'image' => 'cannalicous-canna-cookies-choc-chip-20mg.avif',
            'description' => 'Gluten-free chocolate chip cookies infused with 20mg of full-spectrum cannabinoids per cookie. Canna Collective members only.',
        ],
        'cannalicious-spicy-pecan-cookies' => [
            'name' => 'Cannalicious Spicy Pecan Cookies',
            'unit' => '100 g (10 cookies)',
            'price' => 150.00,
            'sale_price' => null,
            'tags' => ['edibles', 'cookies', 'spicy-pecan', '10mg-per-cookie', 'members-only'],
            'featured' => false,
            'image' => 'cannalicous-canna-cookies-spicy-pecan-nut-100mg.jpg',
            'description' => 'Spicy pecan chocolate chip cookies infused with 10mg of full-spectrum cannabinoids per cookie. Canna Collective members only.',
        ],
        'sodaze-watermelon-gummies' => [
            'name' => 'Sodaze Watermelon Gummies',
            'unit' => '100 mg pack (4 gummies)',
            'price' => 110.00,
            'sale_price' => null,
            'tags' => ['edibles', 'gummies', 'watermelon', '25mg-per-gummy', 'members-only'],
            'featured' => false,
            'image' => 'Sodaze-Watermelon-Gummies-watermelon.webp',
            'description' => 'Watermelon cannabis gummies, 25mg per gummy, 100mg per pack. Not for sale to persons under 18 years. Canna Collective members only.',
        ],
        'sodaze-tropical-gummies' => [
            'name' => 'Sodaze Tropical Gummies',
            'unit' => '200 mg pack (8 gummies)',
            'price' => 220.00,
            'sale_price' => null,
            'tags' => ['edibles', 'gummies', 'tropical', '25mg-per-gummy', 'members-only'],
            'featured' => true,
            'image' => 'Sodaze_Gummies_Tropical_Gummies_200mg.jpg',
            'description' => 'Tropical fruit cannabis gummies, 25mg per gummy, 200mg per pack. Not for sale to persons under 18 years. Canna Collective members only.',
        ],
        'sodaze-berry-haze-soda' => [
            'name' => 'Sodaze Berry Haze Soda',
            'unit' => '250 ml can (6-pack)',
            'price' => 220.00,
            'sale_price' => null,
            'tags' => ['beverages', 'soda', 'berry', '30mg-per-can', 'members-only'],
            'featured' => true,
            'image' => 'sodaze-berry-haze-soda-can-bg-colored.webp',
            'description' => 'Mixed berries cannabis-infused soda, 30mg per 250ml can. Sold as a 6-pack. Not for sale to persons under 18 years. Canna Collective members only.',
        ],
        'sodaze-blueberry-lemonade-soda' => [
            'name' => 'Sodaze Blueberry Lemonade Soda',
            'unit' => '250 ml can (6-pack)',
            'price' => 220.00,
            'sale_price' => null,
            'tags' => ['beverages', 'soda', 'blueberry-lemonade', '30mg-per-can', 'members-only'],
            'featured' => false,
            'image' => 'sodaze-blueberry-lemonade-soda-can-bg-colored.avif',
            'description' => 'Blueberry lemonade cannabis-infused soda, 30mg per 250ml can. Sold as a 6-pack. Not for sale to persons under 18 years. Canna Collective members only.',
        ],
        'sodaze-cherry-pop-soda' => [
            'name' => 'Sodaze Cherry Pop Soda',
            'unit' => '250 ml can (6-pack)',
            'price' => 220.00,
            'sale_price' => null,
            'tags' => ['beverages', 'soda', 'cherry', '30mg-per-can', 'members-only'],
            'featured' => false,
            'image' => 'sodaze-cherry-pop-soda-can.webp',
            'description' => 'Cherry pop cannabis-infused soda, 30mg per 250ml can. Sold as a 6-pack. Not for sale to persons under 18 years. Canna Collective members only.',
        ],
        'sodaze-lemon-meringue-soda' => [
            'name' => 'Sodaze Lemon Meringue Soda',
            'unit' => '250 ml can (6-pack)',
            'price' => 220.00,
            'sale_price' => null,
            'tags' => ['beverages', 'soda', 'lemon-meringue', '30mg-per-can', 'members-only'],
            'featured' => false,
            'image' => 'sodaze-lemon-merringue-soda-can-bg-colored.avif',
            'description' => 'Lemon meringue cannabis-infused soda, 30mg per 250ml can. Sold as a 6-pack. Not for sale to persons under 18 years. Canna Collective members only.',
        ],
        'sodaze-orange-cream-soda' => [
            'name' => 'Sodaze Orange Cream Soda',
            'unit' => '250 ml can (6-pack)',
            'price' => 220.00,
            'sale_price' => null,
            'tags' => ['beverages', 'soda', 'orange-cream', '30mg-per-can', 'members-only'],
            'featured' => false,
            'image' => 'sodaze-orange-cream-soda-can-bg-colored.avif',
            'description' => 'Orange cream cannabis-infused soda, 30mg per 250ml can. Sold as a 6-pack. Not for sale to persons under 18 years. Canna Collective members only.',
        ],
        'sodaze-tropical-punch-soda' => [
            'name' => 'Sodaze Tropical Punch Soda',
            'unit' => '250 ml can (6-pack)',
            'price' => 220.00,
            'sale_price' => null,
            'tags' => ['beverages', 'soda', 'tropical-punch', '30mg-per-can', 'members-only'],
            'featured' => false,
            'image' => 'sodaze-tropical-punch-soda-can-bg-colored.webp',
            'description' => 'Tropical punch cannabis-infused soda, 30mg per 250ml can. Sold as a 6-pack. Not for sale to persons under 18 years. Canna Collective members only.',
        ],
        'taste-of-cannabis-relax-cbd-oil' => [
            'name' => 'Taste of Cannabis RELAX CBD Oil',
            'unit' => '30 ml',
            'price' => 450.00,
            'sale_price' => null,
            'tags' => ['oils', 'cbd', 'relax', 'full-spectrum', 'members-only'],
            'featured' => true,
            'image' => 'taste-of-cannabis-spray-bottle-and-box-300mg.jpg',
            'description' => 'Full-spectrum CBD oil, 300mg per 30ml bottle. THC-free. Not for sale to persons under 18 years. Canna Collective members only.',
        ],
    ];

    public function run(): void
    {
        // Match categories by slug, not id: MySQL auto-increment ids drift on
        // rolled-back transactions, slugs are stable.
        $stores = Store::where('is_active', true)->get();

        foreach (self::PRODUCTS as $slug => $product) {
            $category = Category::where('slug', $this->categorySlugFor($slug))->firstOrFail();
            $imagePath = 'products/' . $this->categorySlugFor($slug) . '/' . $slug . '/' . $product['image'];

            $createdProduct = Product::updateOrCreate(
                ['slug' => $slug],
                [
                    'category_id' => $category->id,
                    'name' => $product['name'],
                    'slug' => $slug,
                    'image' => $imagePath,
                    'images' => [$imagePath],
                    'unit' => $product['unit'],
                    'price' => $product['price'],
                    'sale_price' => $product['sale_price'],
                    'tags' => $product['tags'],
                    'is_featured' => $product['featured'],
                    'is_active' => true,
                ]
            );

            // Deterministic heavy stock at every active store so nothing reads
            // as sold out: 500–1,000 units, derived from slug + store so a
            // re-seed lands on the same number instead of drifting.
            foreach ($stores as $store) {
                $stock = 500 + (hexdec(substr(md5($slug . '-' . $store->slug), 0, 4)) % 501);
                StoreProduct::updateOrCreate(
                    ['product_id' => $createdProduct->id, 'store_id' => $store->id],
                    [
                        'stock_quantity' => $stock,
                        'reserved_quantity' => 0,
                        'is_available' => true,
                    ]
                );
            }
        }

        // Keep historical product rows for orders, but hide anything outside
        // the current catalogue manifest.
        Product::whereNotIn('slug', array_keys(self::PRODUCTS))->update(['is_active' => false]);
    }

    /**
     * Map product slug → category slug.
     */
    private function categorySlugFor(string $slug): string
    {
        if (str_starts_with($slug, 'cannalicious-') || str_starts_with($slug, 'sodaze-watermelon') || str_starts_with($slug, 'sodaze-tropical-gummies')) {
            return 'edibles';
        }
        if (str_starts_with($slug, 'sodaze-')) {
            return 'beverages';
        }
        return 'oils-tinctures';
    }
}
