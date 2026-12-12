<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use App\Models\Store;
use App\Models\StoreProduct;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Http;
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
    /**
     * Image extensions the locally cached apparel files may use.
     *
     * Fake Store mixes JPEG and PNG, so the extension is chosen from the
     * downloaded bytes rather than assumed.
     */
    private const IMAGE_EXTENSIONS = ['jpg', 'png', 'gif', 'webp'];

    /**
     * Pick an extension that matches the image bytes.
     */
    private function imageExtension(string $body): string
    {
        return match (true) {
            str_starts_with($body, "\x89PNG") => 'png',
            str_starts_with($body, 'GIF8') => 'gif',
            str_starts_with($body, 'RIFF') && substr($body, 8, 4) === 'WEBP' => 'webp',
            default => 'jpg',
        };
    }

    /**
     * Placeholder apparel imagery from Fake Store API.
     *
     * Downloaded once into public/products/nxiba and served locally from then
     * on - the app never hotlinks the external service. Offline or production
     * runs simply keep the null placeholder.
     *
     * @param  string[]  $groupSlugs
     * @return array<string, string> group slug => public-relative image path
     */
    private function clothingImagePaths(array $groupSlugs): array
    {
        $dir = public_path('products/nxiba');
        $paths = [];
        $missing = [];

        foreach ($groupSlugs as $slug) {
            $cached = collect(self::IMAGE_EXTENSIONS)
                ->first(fn ($extension) => is_file("{$dir}/{$slug}.{$extension}"));

            if ($cached !== null) {
                $paths[$slug] = "products/nxiba/{$slug}.{$cached}";
            } else {
                $missing[] = $slug;
            }
        }

        if ($missing === []) {
            return $paths;
        }

        try {
            $items = Http::timeout(15)->get('https://fakestoreapi.com/products')->json();
            $urls = collect(is_array($items) ? $items : [])
                ->filter(fn ($item) => str_contains((string) ($item['category'] ?? ''), 'clothing'))
                ->pluck('image')
                ->filter()
                ->values()
                ->all();

            if ($urls === []) {
                return $paths;
            }

            if (! is_dir($dir)) {
                mkdir($dir, 0777, true);
            }

            foreach ($missing as $index => $slug) {
                $body = Http::timeout(20)->get($urls[$index % count($urls)])->body();
                if ($body !== '') {
                    $extension = $this->imageExtension($body);
                    file_put_contents("{$dir}/{$slug}.{$extension}", $body);
                    $paths[$slug] = "products/nxiba/{$slug}.{$extension}";
                }
            }
        } catch (\Throwable $e) {
            report($e);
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
                'name' => 'Nxiba Daily Chino',
                'category' => 'nxiba-bottoms',
                'price' => 449.99,
                'description' => 'Everyday stretch chino with a clean, tapered leg.',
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
                'group' => 'nxiba-canvas-cap',
                'name' => 'Nxiba Canvas Cap',
                'category' => 'nxiba-accessories',
                'price' => 179.99,
                'description' => 'Adjustable canvas cap with an embroidered S.',
                'variants' => ['One size / Navy', 'One size / Orange'],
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
