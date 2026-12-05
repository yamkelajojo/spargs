<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            // Nullable so existing catalogue records remain valid until their
            // supplier packaging has been checked and the facts entered.
            $table->string('cannabinoid_profile', 10)->nullable();
            $table->decimal('mg_per_serving', 8, 2)->nullable();
            $table->unsignedSmallInteger('servings_per_pack')->nullable();
            $table->text('ingredients')->nullable();
            $table->text('allergens')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropColumn([
                'cannabinoid_profile', 'mg_per_serving', 'servings_per_pack',
                'ingredients', 'allergens',
            ]);
        });
    }
};
