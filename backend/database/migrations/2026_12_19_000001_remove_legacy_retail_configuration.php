<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasColumn('products', 'express_available')) {
            Schema::table('products', fn (Blueprint $table) => $table->dropColumn('express_available'));
        }

        if (Schema::hasColumn('stores', 'services')) {
            foreach (DB::table('stores')->whereNotNull('services')->get(['id', 'services']) as $store) {
                $services = json_decode($store->services, true);
                if (is_array($services) && in_array('express', $services, true)) {
                    DB::table('stores')->where('id', $store->id)->update([
                        'services' => json_encode(array_values(array_diff($services, ['express']))),
                    ]);
                }
            }
        }

        // Preserve historical orders and store records while removing the old storefront.
        DB::table('stores')->where('slug', 'kokstad-express')->update(['is_active' => false]);
    }

    public function down(): void
    {
        // Historical configuration cannot be reconstructed safely.
    }
};
