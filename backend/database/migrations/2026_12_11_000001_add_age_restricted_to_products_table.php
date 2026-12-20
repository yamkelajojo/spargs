<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Age-restricted goods (Spargs Sella alcohol).
 *
 * A product flag rather than a hardcoded department check: the checkout age
 * confirmation is enforced by the API for any age-restricted line, whatever
 * department it comes from. Maps onto licence/Stripe-era compliance later.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->boolean('age_restricted')->default(false)->after('department');
            $table->index('age_restricted');
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropIndex(['age_restricted']);
            $table->dropColumn('age_restricted');
        });
    }
};
