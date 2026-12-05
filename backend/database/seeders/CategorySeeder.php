<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        // Keep customer browsing focused on the current member range.
        $categories = [
            ['name' => 'Edibles', 'slug' => 'edibles', 'sort_order' => 1],
            ['name' => 'Beverages', 'slug' => 'beverages', 'sort_order' => 2],
            ['name' => 'Oils & Tinctures', 'slug' => 'oils-tinctures', 'sort_order' => 3],
        ];

        foreach ($categories as $cat) {
            // Idempotent: re-seeding must not die on the unique slug.
            Category::firstOrCreate(['slug' => $cat['slug']], $cat);
        }

        // Retain old category rows for history, but keep them out of browsing.
        Category::whereNotIn('slug', ['edibles', 'beverages', 'oils-tinctures'])->update(['is_active' => false]);
    }
}
