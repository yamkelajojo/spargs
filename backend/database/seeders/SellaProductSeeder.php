<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use App\Models\Store;
use App\Models\StoreProduct;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/**
 * Sample Spargs Sella liquor range.
 *
 * Real South African brands researched from the market (beer dominates,
 * then cider/RTD, wine, spirits and liqueurs). Every pack format is its own
 * SKU - single can/bottle, 6-pack, 24-pack carton - reusing the
 * variant_group / variant_label sibling-row model, so stock and price stay
 * per-pack. Images are intentionally null until Sella photography exists.
 *
 * Age-restricted: every Sella line carries age_restricted = true and the
 * API refuses an order containing one without the checkout confirmation.
 */
class SellaProductSeeder extends Seeder
{
    public function run(): void
    {
        $production = app()->environment('production');
        $categoryIds = Category::query()->pluck('id', 'slug')->all();
        $stores = $production ? collect() : Store::query()->where('is_active', true)->get();

        // label => price (ZAR). One row per pack/size.
        $groups = [
            // ---- Beer ----
            [
                'group' => 'sella-carling-black-label',
                'name' => 'Carling Black Label',
                'category' => 'sella-beer',
                'description' => 'South Africa\'s most-awarded lager, brewed by SAB.',
                'variants' => [
                    ['440ml can', 27.99],
                    ['500ml can', 29.99],
                    ['750ml bottle', 34.99],
                    ['6 × 440ml can', 159.99],
                    ['24 × 440ml carton', 579.99],
                ],
            ],
            [
                'group' => 'sella-castle-lager',
                'name' => 'Castle Lager',
                'category' => 'sella-beer',
                'description' => 'The 1894 classic South African lager.',
                'variants' => [
                    ['330ml bottle', 24.99],
                    ['440ml can', 27.99],
                    ['6 × 330ml bottle', 139.99],
                ],
            ],
            [
                'group' => 'sella-castle-lite',
                'name' => 'Castle Lite',
                'category' => 'sella-beer',
                'description' => 'Crisp, extra-cold lagered beer.',
                'variants' => [
                    ['330ml bottle', 25.99],
                    ['6 × 330ml bottle', 149.99],
                ],
            ],
            [
                'group' => 'sella-hansa-pilsener',
                'name' => 'Hansa Pilsener',
                'category' => 'sella-beer',
                'description' => 'Namibian-born pilsener with a dry finish.',
                'variants' => [
                    ['330ml bottle', 24.99],
                    ['6 × 330ml bottle', 139.99],
                ],
            ],
            [
                'group' => 'sella-windhoek-lager',
                'name' => 'Windhoek Lager',
                'category' => 'sella-beer',
                'description' => 'Pure barley malt lager from Namibia.',
                'variants' => [
                    ['330ml bottle', 26.99],
                    ['440ml can', 28.99],
                ],
            ],

            // ---- Wine ----
            [
                'group' => 'sella-4th-street-sweet-red',
                'name' => '4th Street Sweet Red',
                'category' => 'sella-wine',
                'description' => 'South Africa\'s best-selling sweet red wine.',
                'variants' => [
                    ['750ml bottle', 39.99],
                    ['5L box', 149.99],
                ],
            ],
            [
                'group' => 'sella-kwv-chenin-blanc',
                'name' => 'KWV Chenin Blanc',
                'category' => 'sella-wine',
                'description' => 'Fresh Cape white with stone-fruit notes.',
                'variants' => [['750ml bottle', 89.99]],
            ],
            [
                'group' => 'sella-klein-constantia-vin-de-constance',
                'name' => 'Klein Constantia Vin de Constance',
                'category' => 'sella-wine',
                'description' => 'Historic Cape sweet wine, 500ml.',
                'variants' => [['500ml bottle', 799.99]],
            ],

            // ---- Spirits ----
            [
                'group' => 'sella-gordons-gin',
                'name' => 'Gordon\'s Gin',
                'category' => 'sella-spirits',
                'description' => 'The classic juniper-forward London dry gin.',
                'variants' => [
                    ['200ml bottle', 59.99],
                    ['750ml bottle', 189.99],
                ],
            ],
            [
                'group' => 'sella-klipdrift-brandy',
                'name' => 'Klipdrift Brandy',
                'category' => 'sella-spirits',
                'description' => 'Smooth South African potstill brandy.',
                'variants' => [['750ml bottle', 179.99]],
            ],
            [
                'group' => 'sella-three-ships-whisky',
                'name' => 'Three Ships Whisky',
                'category' => 'sella-spirits',
                'description' => 'Cape-distilled whisky.',
                'variants' => [['750ml bottle', 299.99]],
            ],
            [
                'group' => 'sella-inverroche-gin',
                'name' => 'Inverroche Gin',
                'category' => 'sella-spirits',
                'description' => 'Fynbos-inspired craft gin from Still Bay.',
                'variants' => [['750ml bottle', 449.99]],
            ],
            [
                'group' => 'sella-vusa-vodka',
                'name' => 'Vusa Vodka',
                'category' => 'sella-spirits',
                'description' => 'Sugarcane vodka from KwaZulu-Natal.',
                'variants' => [['750ml bottle', 249.99]],
            ],

            // ---- Cider & RTD ----
            [
                'group' => 'sella-savanna-dry',
                'name' => 'Savanna Dry',
                'category' => 'sella-cider-rtd',
                'description' => 'Crisp, dry apple cider - SA\'s leading cider.',
                'variants' => [
                    ['330ml bottle', 24.99],
                    ['500ml can', 28.99],
                    ['6 × 330ml bottle', 124.99],
                    ['24 × 330ml carton', 459.99],
                ],
            ],
            [
                'group' => 'sella-savanna-angry-lemon',
                'name' => 'Savanna Angry Lemon',
                'category' => 'sella-cider-rtd',
                'description' => 'Dry cider with a sharp lemon edge.',
                'variants' => [
                    ['500ml can', 28.99],
                    ['6 × 500ml can', 174.99],
                ],
            ],
            [
                'group' => 'sella-brutal-fruit-ruby-apple',
                'name' => 'Brutal Fruit Ruby Apple',
                'category' => 'sella-cider-rtd',
                'description' => 'Sparkling apple fruit beer, served cold.',
                'variants' => [
                    ['275ml bottle', 22.99],
                    ['6 × 275ml bottle', 119.99],
                ],
            ],

            // ---- Liqueurs ----
            [
                'group' => 'sella-amarula',
                'name' => 'Amarula',
                'category' => 'sella-liqueurs',
                'description' => 'Marula fruit cream liqueur.',
                'variants' => [
                    ['375ml bottle', 149.99],
                    ['750ml bottle', 269.99],
                ],
            ],
        ];

        $catalogSlugs = [];
        $sortOrder = 0;

        foreach ($groups as $group) {
            if (! isset($categoryIds[$group['category']])) {
                continue;
            }

            foreach ($group['variants'] as [$label, $price]) {
                $sortOrder++;
                $name = "{$group['name']} — {$label}";
                $slug = Str::slug("{$group['name']} {$label}");
                $catalogSlugs[] = $slug;

                $attributes = [
                    'category_id' => $categoryIds[$group['category']],
                    'department' => 'sella',
                    'age_restricted' => true,
                    'variant_group' => $group['group'],
                    'variant_label' => $label,
                    'name' => $name,
                    'slug' => $slug,
                    'description' => $group['description'],
                    'image' => null,
                    'images' => null,
                    'unit' => $label,
                    'price' => $price,
                    'sale_price' => null,
                    'tags' => ['sella', 'alcohol'],
                    'is_featured' => false,
                    'is_active' => true,
                    'sort_order' => $sortOrder,
                ];

                $product = $production
                    ? Product::firstOrCreate(['slug' => $slug], $attributes)
                    : Product::updateOrCreate(['slug' => $slug], $attributes);

                foreach ($stores as $store) {
                    $stock = 20 + (hexdec(substr(md5($slug.'-'.$store->slug), 0, 4)) % 41);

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
                ->where('department', 'sella')
                ->whereNotIn('slug', $catalogSlugs)
                ->update(['is_active' => false]);
        }
    }
}
