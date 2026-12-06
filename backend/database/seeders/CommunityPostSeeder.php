<?php

namespace Database\Seeders;

use App\Models\CommunityPost;
use Illuminate\Database\Seeder;

class CommunityPostSeeder extends Seeder
{
    public function run(): void
    {
        CommunityPost::firstOrCreate(['slug' => 'spargs-supports-local-schools'], [
            'title' => 'Spargs Supports Local Schools',
            'content' => 'We donated school supplies to 5 primary schools around Kokstad. Thank you to our customers for making this possible!',
            'category' => 'csr',
            'event_date' => '2026-06-15',
            'is_published' => true,
        ]);

        CommunityPost::firstOrCreate(['slug' => 'kokstad-store-grand-opening'], [
            'title' => 'Kokstad Store Grand Opening',
            'content' => 'Our Kokstad hub is open: supermarket, 24-hour Express, fuel forecourt and Nxiba Clothing under one roof.',
            'category' => 'gallery',
            'event_date' => '2026-05-01',
            'is_published' => true,
        ]);

        CommunityPost::firstOrCreate(['slug' => 'food-drive-2026'], [
            'title' => 'Food Drive 2026',
            'content' => 'Join us for our annual food drive. Donate non-perishable items at any Spargs store.',
            'category' => 'csr',
            'event_date' => '2026-07-20',
            'is_published' => true,
        ]);

        CommunityPost::firstOrCreate(['slug' => 'kokstad-community-cleanup'], [
            'title' => 'Kokstad Community Clean-up',
            'content' => 'Our team spent the morning cleaning up around town. Small actions make a big difference!',
            'category' => 'gallery',
            'event_date' => '2026-04-22',
            'is_published' => true,
        ]);
    }
}
