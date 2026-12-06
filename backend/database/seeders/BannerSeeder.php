<?php

namespace Database\Seeders;

use App\Models\BannerCreative;
use App\Models\Special;
use App\Models\Store;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class BannerSeeder extends Seeder
{
    public function run(): void
    {
        $store = Store::first();
        $creatorId = (int) (\App\Models\User::query()->min('id') ?? 0);
        if ($creatorId === 0) {
            $this->command?->warn('Skipped BannerSeeder: no users exist yet.');

            return;
        }

        $launchSpecial = Special::where('slug', 'spargs-launch')->first();

        $banners = [
            [
                'name' => 'Spargs Launch',
                'store_id' => $store?->id,
                'status' => 'published',
                'start_date' => Carbon::now()->subDays(7),
                'end_date' => Carbon::now()->addDays(60),
                'created_by' => $creatorId,
                'special_id' => $launchSpecial?->id,
                'slides' => [
                    [
                        'title' => 'Spargs Launch',
                        'subtitle' => 'Explore the Spargs range',
                        'ctaLabel' => 'Shop the range',
                        'url' => '/products',
                        'bgType' => 'gradient',
                        'colors' => ['#00468B', '#F37021'],
                        'pattern' => 'dots',
                    ],
                    [
                        'title' => 'Groceries, home & more',
                        'subtitle' => 'Everyday essentials for the whole family',
                        'ctaLabel' => 'Shop groceries',
                        'url' => '/products',
                        'bgType' => 'gradient',
                        'colors' => ['#F37021', '#0A1628'],
                        'pattern' => 'lines',
                    ],
                ],
            ],
            [
                'name' => 'Welcome to Spargs',
                'store_id' => $store?->id,
                'status' => 'published',
                'start_date' => Carbon::now()->subDays(7),
                'end_date' => Carbon::now()->addDays(60),
                'created_by' => $creatorId,
                'slides' => [
                    [
                        'title' => 'The Spargs range',
                        'subtitle' => 'Explore groceries, homeware and everyday essentials from Spargs',
                        'ctaLabel' => 'Shop Now',
                        'url' => '/products',
                        'bgType' => 'gradient',
                        'colors' => ['#F37021', '#00468B'],
                        'pattern' => 'dots',
                    ],
                    [
                        'title' => 'Find a Spargs store',
                        'subtitle' => 'Browse our Kokstad and Eastern Cape locations',
                        'ctaLabel' => 'View stores',
                        'url' => '/stores',
                        'bgType' => 'gradient',
                        'colors' => ['#00468B', '#0A1628'],
                        'pattern' => 'lines',
                    ],
                ],
            ],
        ];

        foreach ($banners as $bannerData) {
            BannerCreative::updateOrCreate(['name' => $bannerData['name']], $bannerData);
        }
    }
}
