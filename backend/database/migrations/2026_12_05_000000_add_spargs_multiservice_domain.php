<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. Extend stores table
        Schema::table('stores', function (Blueprint $table) {
            $table->json('services')->default('[]')->comment('Enabled services: grocery, express, nxiba, fuel, homeware');
            $table->boolean('is_24_hour')->default(false);
            $table->boolean('supports_delivery')->default(true);
            $table->boolean('supports_pickup')->default(true);
            $table->json('fuel_station_config')->nullable()->comment('pump info, grades');
            $table->timestamp('last_service_sync')->nullable();
        });

        // 2. Create store_services pivot (preferred over JSON for admin editing)
        Schema::create('store_services', function (Blueprint $table) {
            $table->id();
            $table->foreignId('store_id')->constrained()->onDelete('cascade');
            $table->string('service')->comment('grocery|express|nxiba|fuel|homeware');
            $table->json('config')->nullable();
            $table->timestamps();
            $table->unique(['store_id', 'service']);
        });

        // 3. Extend products table. `department` is owned by
        // 2026_12_07_000001 (default 'grocery'), so it is not added here.
        Schema::table('products', function (Blueprint $table) {
            $table->boolean('express_available')->default(false);
            // Remove cannabis fields if they exist (we'll handle removal separately or ignore if missing)
            // Note: we don't drop columns here to avoid errors if already removed in a prior uncommitted state,
            // but we mark them as deprecated/nullable in the model.
        });

        // 4. Create product_variants
        Schema::create('product_variants', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->onDelete('cascade');
            $table->string('size')->nullable();
            $table->string('colour')->nullable();
            $table->string('sku')->unique();
            $table->string('barcode')->nullable()->unique();
            $table->decimal('price_delta', 8, 2)->default(0.00);
            $table->timestamps();
        });

        // 5. Extend store_product (price override)
        Schema::table('store_product', function (Blueprint $table) {
            $table->decimal('price_override', 8, 2)->nullable()->comment('Per-store price; fallback to product price');
            $table->foreignId('product_variant_id')->nullable()->constrained()->onDelete('set null');
        });

        // 6. fuel_prices is owned by 2026_12_07_000002 (label, sort order,
        //    active flag), so it is not created here.

        // 7. Extend cart_items
        Schema::table('cart_items', function (Blueprint $table) {
            $table->string('service_group')->default('main')->comment('main|nxiba');
            $table->foreignId('product_variant_id')->nullable()->constrained()->onDelete('set null');
            // Unique key: user + group + product + variant.
            // cart_items has no store_id column, so it cannot be part of the key.
            $table->unique(['user_id', 'service_group', 'product_id', 'product_variant_id']);
        });

        // 8. Orders service columns are owned by
        //    2026_12_18_000001 and payment_method by 2026_08_21_000002.

        // 9. payment_intents is owned by 2026_12_07_000003.

        // 10. Extend order_items (snapshot variant/department)
        Schema::table('order_items', function (Blueprint $table) {
            $table->string('department')->nullable();
            $table->foreignId('product_variant_id')->nullable()->constrained()->onDelete('set null');
            $table->string('sku_snapshot')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('order_items', function (Blueprint $table) {
            $table->dropColumn(['department', 'product_variant_id', 'sku_snapshot']);
        });
        Schema::table('cart_items', function (Blueprint $table) {
            $table->dropUnique(['user_id', 'service_group', 'product_id', 'product_variant_id']);
            $table->dropColumn(['service_group', 'product_variant_id']);
        });
        Schema::table('store_product', function (Blueprint $table) {
            $table->dropColumn(['price_override', 'product_variant_id']);
        });
        Schema::dropIfExists('product_variants');
        Schema::table('products', function (Blueprint $table) {
            $table->dropColumn(['department', 'express_available']);
        });
        Schema::dropIfExists('store_services');
        Schema::table('stores', function (Blueprint $table) {
            $table->dropColumn(['services', 'is_24_hour', 'supports_delivery', 'supports_pickup', 'fuel_station_config', 'last_service_sync']);
        });
    }
};
