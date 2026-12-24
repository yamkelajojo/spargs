<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use App\Models\Store;
use App\Models\StoreProduct;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/**
 * Sample Nxiba clothing range.
 *
 * Each size/colour is a real Product row (own slug, price and stock) grouped
 * by `variant_group`; the detail page treats the group as one style with a
 * variant picker. This keeps the existing cart/checkout/order pipeline intact
 * instead of adding a parallel variant-aware basket. Real Nxiba data replaces
 * these by slug, same as the grocery placeholder catalogue.
 */
class NxibaProductSeeder extends Seeder
{
    /** Resolve the bundled product photo for each clothing style. */
    private function clothingImagePaths(array $groupSlugs): array
    {
        $extensions = ['png', 'webp', 'jpg', 'jpeg', 'avif'];
        $paths = [];
        foreach ($groupSlugs as $slug) {
            foreach ($extensions as $extension) {
                $path = "products/nxiba/{$slug}.{$extension}";
                if (is_file(public_path($path))) {
                    $paths[$slug] = $path;
                    break;
                }
            }
        }

        return $paths;
    }

    public function run(): void
    {
        $production = app()->environment('production');
        $categoryIds = Category::query()->pluck('id', 'slug')->all();
        $stores = $production ? collect() : Store::query()->where('is_active', true)->get();

        $groups = [
            [
                'group' => 'nxiba-heritage-tee',
                'name' => 'Nxiba Heritage Tee',
                'category' => 'nxiba-tops',
                'price' => 249.99,
                'description' => 'Soft cotton tee carrying the Spargs horizon mark.',
                'variants' => ['Navy / S', 'Navy / M', 'Navy / L', 'White / M', 'White / L'],
            ],
            [
                'group' => 'nxiba-daily-chino',
                'name' => 'Nxiba Everyday Joggers',
                'category' => 'nxiba-bottoms',
                'price' => 449.99,
                'description' => 'Everyday joggers with a soft brushed-back interior and cuffed hem.',
                'variants' => ['Stone / 30', 'Stone / 32', 'Stone / 34', 'Navy / 32'],
            ],
            [
                'group' => 'nxiba-court-sneaker',
                'name' => 'Nxiba Court Sneaker',
                'category' => 'nxiba-footwear',
                'price' => 699.99,
                'description' => 'Low-profile court sneaker with a cushioned insole.',
                'variants' => ['White / 7', 'White / 8', 'White / 9', 'Black / 8', 'Black / 9'],
            ],
            [
                'group' => 'nxiba-classic-hoodie',
                'name' => 'Nxiba Classic Hoodie',
                'category' => 'nxiba-tops',
                'price' => 599.99,
                'description' => 'Heavyweight brushed-back hoodie with a kangaroo pocket.',
                'variants' => ['Navy / S', 'Navy / M', 'Navy / L', 'Grey / M', 'Grey / L'],
            ],
            [
                'group' => 'nxiba-pique-polo',
                'name' => 'Nxiba Pique Polo',
                'category' => 'nxiba-tops',
                'price' => 329.99,
                'description' => 'Breathable cotton pique polo with a short placket.',
                'variants' => ['White / M', 'White / L', 'Navy / M'],
            ],
            [
                'group' => 'nxiba-linen-shirt',
                'name' => 'Nxiba Linen Shirt',
                'category' => 'nxiba-tops',
                'price' => 399.99,
                'description' => 'Relaxed linen shirt for warm Eastern Cape days.',
                'variants' => ['Sand / M', 'Sand / L', 'White / M'],
            ],
            [
                'group' => 'nxiba-varsity-jacket',
                'name' => 'Nxiba Puffer Jacket',
                'category' => 'nxiba-tops',
                'price' => 899.99,
                'description' => 'Lightweight puffer jacket with a warm fill and zip front.',
                'variants' => ['Navy / M', 'Navy / L'],
            ],
            [
                'group' => 'nxiba-cargo-shorts',
                'name' => 'Nxiba Cargo Shorts',
                'category' => 'nxiba-bottoms',
                'price' => 379.99,
                'description' => 'Everyday cargo shorts with deep side pockets.',
                'variants' => ['Khaki / 30', 'Khaki / 32', 'Khaki / 34'],
            ],
            [
                'group' => 'nxiba-track-pants',
                'name' => 'Nxiba Training Leggings',
                'category' => 'nxiba-bottoms',
                'price' => 429.99,
                'description' => 'Stretch training leggings with a wide waistband.',
                'variants' => ['Navy / S', 'Navy / M', 'Navy / L'],
            ],
            [
                'group' => 'nxiba-trail-runner',
                'name' => 'Nxiba Trail Runner',
                'category' => 'nxiba-footwear',
                'price' => 849.99,
                'description' => 'Cushioned trail runner with a grippy outsole.',
                'variants' => ['Grey / 7', 'Grey / 8', 'Grey / 9', 'Black / 8'],
            ],
            [
                'group' => 'nxiba-slip-on-sandal',
                'name' => 'Nxiba Slip-On Sandal',
                'category' => 'nxiba-footwear',
                'price' => 249.99,
                'description' => 'Quick slip-on sandal for the house and the braai.',
                'variants' => ['Black / 7', 'Black / 8', 'Black / 9'],
            ],
            [
                'group' => 'nxiba-knit-beanie',
                'name' => 'Nxiba Knit Beanie',
                'category' => 'nxiba-accessories',
                'price' => 129.99,
                'description' => 'Ribbed knit beanie with a folded cuff.',
                'variants' => ['One size / Navy', 'One size / Orange'],
            ],
            [
                'group' => 'nxiba-canvas-tote',
                'name' => 'Nxiba Everyday Tote',
                'category' => 'nxiba-accessories',
                'price' => 199.99,
                'description' => 'Roomy everyday tote for market days.',
                'variants' => ['One size / Natural'],
            ],
        ];

        $catalogSlugs = [];
        $sortOrder = 0;

        $images = $production ? [] : $this->clothingImagePaths(array_column($groups, 'group'));

        foreach ($groups as $group) {
            if (! isset($categoryIds[$group['category']])) {
                continue;
            }

            foreach ($group['variants'] as $label) {
                $sortOrder++;
                $name = "{$group['name']} — {$label}";
                $slug = Str::slug("{$group['name']} {$label}");
                $catalogSlugs[] = $slug;

                $attributes = [
                    'category_id' => $categoryIds[$group['category']],
                    'department' => 'nxiba',
                    'variant_group' => $group['group'],
                    'variant_label' => $label,
                    'name' => $name,
                    'slug' => $slug,
                    'description' => $group['description'],
                    'image' => $images[$group['group']] ?? null,
                    'images' => isset($images[$group['group']]) ? [$images[$group['group']]] : null,
                    'unit' => $label,
                    'price' => $group['price'],
                    'sale_price' => null,
                    'tags' => ['nxiba', 'clothing'],
                    'is_featured' => false,
                    'is_active' => true,
                    'sort_order' => $sortOrder,
                ];

                $product = $production
                    ? Product::firstOrCreate(['slug' => $slug], $attributes)
                    : Product::updateOrCreate(['slug' => $slug], $attributes);

                foreach ($stores as $store) {
                    $stock = 40 + (hexdec(substr(md5($slug.'-'.$store->slug), 0, 4)) % 61);

                    StoreProduct::firstOrCreate(
                        ['product_id' => $product->id, 'store_id' => $store->id],
                        [
                            'stock_quantity' => $stock,
                            'reserved_quantity' => 0,
                            'is_available' => true,
                        ]
                    );
                }
            }
        }

        if (! $production) {
            Product::query()
                ->where('department', 'nxiba')
                ->whereNotIn('slug', $catalogSlugs)
                ->update(['is_active' => false]);
        }
    }
}
