<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('stores', function (Blueprint $table) {
            // Already added by 2026_12_05_000000 on fresh databases.
            if (! Schema::hasColumn('stores', 'services')) {
                $table->json('services')->nullable();
            }
        });
        Schema::table('orders', function (Blueprint $table) {
            $table->string('service', 20)->default('grocery');
            $table->string('service_group', 20)->default('main');
            $table->string('pickup_point', 30)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn(['service', 'service_group', 'pickup_point']);
        });
        Schema::table('stores', fn (Blueprint $table) => $table->dropColumn('services'));
    }
};
