<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\Store;
use App\Models\StoreStaff;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
        public function run(): void
    {
        if (app()->environment('production')) {
            $this->call([
                StoreSeeder::class,
                CategorySeeder::class,
                ProductSeeder::class,
                NxibaProductSeeder::class,
                SellaProductSeeder::class,
                FuelPriceSeeder::class,
            ]);

            return;
        }

        // Demo accounts and fixture data are only seeded outside production.
        $developerPassword = env('DEVELOPER_PASSWORD') ?: 'password';

        User::firstOrCreate(
            ['email' => env('DEVELOPER_EMAIL') ?: 'dev@spargs.co.za'],
            [
                'name' => 'Developer',
                'password' => Hash::make($developerPassword),
                'role' => UserRole::Developer,
                'phone' => '+27 82 000 0000',
                'is_active' => true,
            ]
        );

        // firstOrCreate keeps `db:seed` idempotent instead of dying on the
        // users.email unique index when demo data already exists.
        User::firstOrCreate(
            ['email' => env('DEMO_CUSTOMER_EMAIL') ?: 'customer@spargs.co.za'],
            [
                'name' => 'Spargs Customer',
                'password' => Hash::make(env('DEMO_CUSTOMER_PASSWORD') ?: 'password'),
                'role' => UserRole::Customer,
                'phone' => '+27 72 000 0000',
                'is_active' => true,
            ]
        );

        $this->call([
            StoreSeeder::class,
            CategorySeeder::class,
            ProductSeeder::class,
            // After ProductSeeder: its non-production cleanup deactivates any
            // product outside the grocery dataset, Nxiba included.
            NxibaProductSeeder::class,
            SellaProductSeeder::class,
            FuelPriceSeeder::class,
            RiderSeeder::class,
            OrderSeeder::class,
            RecipeSeeder::class,
            SouthAfricanRecipeSeeder::class,
            CommunityPostSeeder::class,
            CareerSeeder::class,
            UserTrackingSeeder::class,
            RiderDeliverySeeder::class,
            SpecialSeeder::class,
            BannerSeeder::class,
        ]);

        // Demo store manager, owner and logistics officer are linked to the
        // seeded flagship store for local development.
        $manager = User::firstOrCreate(
            ['email' => 'manager@spargs.co.za'],
            [
                'name' => 'Minentle Sokhulu',
                'password' => Hash::make('password'),
                'role' => UserRole::StoreManager,
                'phone' => '+27 82 000 0001',
                'is_active' => true,
            ]
        );

        $flagship = Store::where('slug', 'kokstad')->first();
        if ($flagship !== null) {
            StoreStaff::firstOrCreate(
                ['user_id' => $manager->id],
                ['store_id' => $flagship->id, 'role' => 'store_manager']
            );
        }

        // Demo store owner: resolves a Store through stores.owner_id
        // (see StoreContext / User::store). Every unowned store is adopted so
        // the owner account reaches all Spargs stores, but a real owner's
        // store is never stolen on re-seed.
        $owner = User::firstOrCreate(
            ['email' => 'owner@spargs.co.za'],
            [
                'name' => 'Store Owner',
                'password' => Hash::make('password'),
                'role' => UserRole::StoreOwner,
                'phone' => '+27 82 000 0002',
                'is_active' => true,
            ]
        );

        Store::query()
            ->where(fn ($q) => $q->whereNull('owner_id')->orWhere('owner_id', $owner->id))
            ->update(['owner_id' => $owner->id]);

        // Demo logistics officer: resolves a Store through StoreStaff,
        // same as the manager.
        $logistics = User::firstOrCreate(
            ['email' => 'logistics@spargs.co.za'],
            [
                'name' => 'Logistics Officer',
                'password' => Hash::make('password'),
                'role' => UserRole::LogisticsOfficer,
                'phone' => '+27 82 000 0003',
                'is_active' => true,
            ]
        );

        if ($flagship !== null) {
            StoreStaff::firstOrCreate(
                ['user_id' => $logistics->id],
                ['store_id' => $flagship->id, 'role' => 'logistics_officer']
            );
        }

        // Demo/mock shopper for trying the customer app (cart, checkout).
        User::firstOrCreate(
            ['email' => 'mock@spargs.co.za'],
            [
                'name' => 'Mock Shopper',
                'password' => Hash::make('password'),
                'role' => UserRole::Customer,
                'phone' => '+27 72 000 0001',
                'is_active' => true,
            ]
        );
    }
}
