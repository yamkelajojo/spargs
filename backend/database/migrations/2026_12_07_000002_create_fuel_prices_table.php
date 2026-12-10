<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Fuel is informational in v1: the forecourt publishes grades and per-litre
 * prices, but there is no fuel order model (pump convenience items are ordinary
 * Express pickup orders). Prices are stored in integer cents, matching the
 * money contract used everywhere else in the API.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('fuel_prices', function (Blueprint $table) {
            $table->id();
            $table->foreignId('store_id')->constrained()->cascadeOnDelete();
            $table->string('grade', 30);
            $table->string('label', 60);
            $table->unsignedInteger('price_cents');
            $table->timestamp('effective_at')->nullable();
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['store_id', 'grade']);
            $table->index(['store_id', 'is_active']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('fuel_prices');
    }
};
