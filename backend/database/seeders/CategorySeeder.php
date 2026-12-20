<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        $production = app()->environment('production');

        // Match the actual supermarket aisle folders in assets/images/products.
        $categories = [
            ['name' => 'Fruits & Vegetables', 'slug' => 'fruits-vegetables', 'sort_order' => 1],
            ['name' => 'Meat & Poultry', 'slug' => 'meat-poultry', 'sort_order' => 2],
            ['name' => 'Bakery', 'slug' => 'bakery', 'sort_order' => 3],
            ['name' => 'Dairy & Eggs', 'slug' => 'dairy-eggs', 'sort_order' => 4],
            ['name' => 'Beverages', 'slug' => 'beverages', 'sort_order' => 5],
            ['name' => 'Snacks & Treats', 'slug' => 'snacks-treats', 'sort_order' => 6],
            ['name' => 'Pantry Staples', 'slug' => 'pantry-staples', 'sort_order' => 7],
            ['name' => 'Frozen Foods', 'slug' => 'frozen-foods', 'sort_order' => 8],
            ['name' => 'Household', 'slug' => 'household', 'sort_order' => 9],
            ['name' => 'Baby & Toddler', 'slug' => 'baby-toddler', 'sort_order' => 10],
            ['name' => 'Health & Beauty', 'slug' => 'health-beauty', 'sort_order' => 11],
            ['name' => 'Pet Supplies', 'slug' => 'pet-supplies', 'sort_order' => 12],
            ['name' => 'Ready Meals & Deli', 'slug' => 'ready-meals-deli', 'sort_order' => 13],
            ['name' => 'Stationery & School', 'slug' => 'stationery-school', 'sort_order' => 14],
            // Nxiba clothing department. Same catalogue machinery, scoped by
            // products.department = 'nxiba'.
            ['name' => 'Nxiba Tops', 'slug' => 'nxiba-tops', 'sort_order' => 20],
            ['name' => 'Nxiba Bottoms', 'slug' => 'nxiba-bottoms', 'sort_order' => 21],
            ['name' => 'Nxiba Footwear', 'slug' => 'nxiba-footwear', 'sort_order' => 22],
            ['name' => 'Nxiba Accessories', 'slug' => 'nxiba-accessories', 'sort_order' => 23],

            // Spargs Sella liquor department. Same catalogue machinery,
            // scoped by products.department = 'sella'.
            ['name' => 'Sella Beer', 'slug' => 'sella-beer', 'sort_order' => 30],
            ['name' => 'Sella Wine', 'slug' => 'sella-wine', 'sort_order' => 31],
            ['name' => 'Sella Spirits', 'slug' => 'sella-spirits', 'sort_order' => 32],
            ['name' => 'Sella Cider & RTD', 'slug' => 'sella-cider-rtd', 'sort_order' => 33],
            ['name' => 'Sella Liqueurs', 'slug' => 'sella-liqueurs', 'sort_order' => 34],
        ];

        foreach ($categories as $cat) {
            if ($production) {
                Category::firstOrCreate(['slug' => $cat['slug']], [...$cat, 'is_active' => true]);
            } else {
                Category::updateOrCreate(['slug' => $cat['slug']], [...$cat, 'is_active' => true]);
            }
        }

        if ($production) {
            $legacyCategoryIds = Category::query()
                ->whereNotIn('slug', array_column($categories, 'slug'))
                ->pluck('id');

            Category::query()->whereIn('id', $legacyCategoryIds)->update(['is_active' => false]);
            Product::query()->whereIn('category_id', $legacyCategoryIds)->update(['is_active' => false]);

            return;
        }

        Category::whereNotIn('slug', array_column($categories, 'slug'))->update(['is_active' => false]);

        // Existing demo SKUs belong to the former cannabis storefront. Keep
        // their order history intact, but never expose them in Spargs aisles.
        Product::query()->update(['is_active' => false]);
    }
}
