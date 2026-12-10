<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use App\Models\Store;
use App\Models\StoreProduct;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\File;
use RuntimeException;

class ProductSeeder extends Seeder
{
    public function run(): void
    {
        $production = app()->environment('production');
        $datasetPath = base_path('../products_dataset/products.json');
        if (! File::isFile($datasetPath)) {
            throw new RuntimeException("Product catalogue dataset not found: {$datasetPath}");
        }

        $dataset = json_decode(File::get($datasetPath), true, 512, JSON_THROW_ON_ERROR);
        if (! is_array($dataset) || ! is_array($dataset['products'] ?? null) || $dataset['products'] === []) {
            throw new RuntimeException("Product catalogue dataset is empty or invalid: {$datasetPath}");
        }

        $categoryIds = Category::query()->pluck('id', 'slug')->all();
        $stores = $production ? collect() : Store::query()->where('is_active', true)->get();
        $catalogSlugs = [];

        foreach ($dataset['products'] as $product) {
            $slug = $product['slug'] ?? null;
            $categorySlug = $product['category'] ?? null;

            if (! is_string($slug) || ! is_string($categorySlug) || ! isset($categoryIds[$categorySlug])) {
                throw new RuntimeException('Product catalogue contains an invalid slug or unknown category.');
            }

            $imagePath = $this->productImagePath($product['image'] ?? null);
            $catalogSlugs[] = $slug;

            $attributes = [
                'category_id' => $categoryIds[$categorySlug],
                'name' => $product['name'],
                'slug' => $slug,
                'image' => $imagePath,
                'images' => [$imagePath],
                'unit' => $product['unit'],
                'price' => $product['price'],
                'sale_price' => $product['sale_price'] ?? null,
                'tags' => $product['tags'] ?? [],
                'is_featured' => $product['is_featured'] ?? false,
                'is_active' => true,
            ];
            $seededProduct = $production
                ? Product::firstOrCreate(['slug' => $slug], $attributes)
                : Product::updateOrCreate(['slug' => $slug], $attributes);

            foreach ($stores as $store) {
                $stock = 500 + (hexdec(substr(md5($slug.'-'.$store->slug), 0, 4)) % 501);

                StoreProduct::firstOrCreate(
                    ['product_id' => $seededProduct->id, 'store_id' => $store->id],
                    [
                        'stock_quantity' => $stock,
                        'reserved_quantity' => 0,
                        'is_available' => true,
                    ]
                );
            }
        }

        if (! $production) {
            Product::query()->whereNotIn('slug', $catalogSlugs)->update(['is_active' => false]);
        }
    }

    private function productImagePath(mixed $image): string
    {
        $image = is_string($image) ? str_replace('\\', '/', $image) : '';
        if (! str_starts_with($image, 'images/')) {
            throw new RuntimeException('Product catalogue contains an invalid image path.');
        }

        $relativePath = substr($image, strlen('images/'));
        if ($relativePath === '' || str_contains($relativePath, '..') || count(explode('/', $relativePath)) !== 2) {
            throw new RuntimeException("Product catalogue contains an unsafe image path: {$image}");
        }

        $publicPath = 'products/'.$relativePath;
        $destination = public_path($publicPath);
        if (! File::isFile($destination)) {
            $source = base_path('../assets/images/products/'.$relativePath);
            if (! File::isFile($source)) {
                throw new RuntimeException("Product image is missing from assets/images/products: {$relativePath}");
            }

            File::ensureDirectoryExists(dirname($destination));
            if (! File::copy($source, $destination) || ! File::isFile($destination)) {
                throw new RuntimeException("Product image could not be copied to backend/public: {$publicPath}");
            }
        }

        return $publicPath;
    }
}
