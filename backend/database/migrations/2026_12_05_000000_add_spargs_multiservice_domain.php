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

        // 3. Extend products table
        Schema::table('products', function (Blueprint $table) {
            $table->string('department')->nullable()->comment('grocery|nxiba|fuel|homeware');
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

        // 6. Create fuel_prices
        Schema::create('fuel_prices', function (Blueprint $table) {
            $table->id();
            $table->foreignId('store_id')->constrained()->onDelete('cascade');
            $table->string('grade')->comment('93|95|diesel');
            $table->integer('price_cents');
            $table->timestamp('effective_at');
            $table->timestamps();
            $table->unique(['store_id', 'grade', 'effective_at']);
        });

        // 7. Extend cart_items
        Schema::table('cart_items', function (Blueprint $table) {
            $table->string('service_group')->default('main')->comment('main|nxiba');
            $table->foreignId('product_variant_id')->nullable()->constrained()->onDelete('set null');
            // Unique key: user + group + product + variant
            $table->unique(['user_id', 'service_group', 'product_id', 'product_variant_id', 'store_id']);
        });

        // 8. Extend orders
        Schema::table('orders', function (Blueprint $table) {
            $table->string('service')->nullable()->comment('grocery|express|nxiba|fuel|homeware');
            $table->string('service_group')->default('main');
            $table->string('pickup_point')->nullable()->comment('store_counter|express_counter|fuel_pump');
            $table->string('payment_method')->default('card')->comment('card|cash_on_delivery');
        });

        // 9. Create payment_intents
        Schema::create('payment_intents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->onDelete('cascade');
            $table->string('provider')->default('simulated')->comment('simulated|stripe');
            $table->string('provider_intent_id')->nullable();
            $table->string('client_secret')->nullable();
            $table->integer('amount_cents');
            $table->string('currency')->default('ZAR');
            $table->string('status')->default('pending')->comment('pending|succeeded|failed|refunded');
            $table->string('idempotency_key')->unique();
            $table->json('metadata')->nullable();
            $table->timestamps();
        });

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
        Schema::dropIfExists('payment_intents');
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn(['service', 'service_group', 'pickup_point', 'payment_method']);
        });
        Schema::table('cart_items', function (Blueprint $table) {
            $table->dropUnique(['user_id', 'service_group', 'product_id', 'product_variant_id', 'store_id']);
            $table->dropColumn(['service_group', 'product_variant_id']);
        });
        Schema::dropIfExists('fuel_prices');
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
