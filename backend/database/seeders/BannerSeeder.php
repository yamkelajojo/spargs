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

        $foundersDrop = Special::where('slug', 'founders-drop')->first();

        $banners = [
            [
                'name' => "Founder's Drop",
                'store_id' => $store?->id,
                'status' => 'published',
                'start_date' => Carbon::now()->subDays(7),
                'end_date' => Carbon::now()->addDays(60),
                'created_by' => $creatorId,
                'special_id' => $foundersDrop?->id,
                'slides' => [
                    [
                        'title' => "Founder's Drop",
                        'subtitle' => "Explore the Canna Collective members' range",
                        'ctaLabel' => 'Shop the range',
                        'url' => '/products',
                        'bgType' => 'gradient',
                        'colors' => ['#EFE51D', '#161614'],
                        'pattern' => 'dots',
                    ],
                    [
                        'title' => 'Edibles, drinks, oils',
                        'subtitle' => 'Cannabis for registered members, 18+ only',
                        'ctaLabel' => 'Become a member',
                        'url' => '/auth/register',
                        'bgType' => 'gradient',
                        'colors' => ['#292925', '#161614'],
                        'pattern' => 'lines',
                    ],
                ],
            ],
            [
                'name' => 'Welcome to Canna Collective',
                'store_id' => $store?->id,
                'status' => 'published',
                'start_date' => Carbon::now()->subDays(7),
                'end_date' => Carbon::now()->addDays(60),
                'created_by' => $creatorId,
                'slides' => [
                    [
                        'title' => "The members' range",
                        'subtitle' => 'Explore edibles, beverages and oils from Canna Collective',
                        'ctaLabel' => 'Shop Now',
                        'url' => '/products',
                        'bgType' => 'gradient',
                        'colors' => ['#EFE51D', '#292925'],
                        'pattern' => 'dots',
                    ],
                    [
                        'title' => 'Find a Canna Collective store',
                        'subtitle' => 'Browse the Rosebank, Centurion and Bedford Centre locations',
                        'ctaLabel' => 'View stores',
                        'url' => '/stores',
                        'bgType' => 'gradient',
                        'colors' => ['#292925', '#161614'],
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
