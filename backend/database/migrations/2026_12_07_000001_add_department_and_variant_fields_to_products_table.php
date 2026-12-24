<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Nxiba uses the existing catalogue instead of a parallel product system.
 *
 * - `department` scopes /api/products?department=nxiba and keeps clothing out
 *   of grocery-only queries.
 * - A size/colour variant is its own Product row (real SKU, own stock and
 *   price) grouped by `variant_group` and labelled by `variant_label`. That
 *   keeps cart, checkout, stock and order snapshots untouched.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            if (! Schema::hasColumn('products', 'department')) {
                $table->string('department', 20)->default('grocery')->after('category_id');
                $table->index('department');
            }
            $table->string('variant_group', 120)->nullable()->after('slug');
            $table->string('variant_label', 120)->nullable()->after('variant_group');

            $table->index('variant_group');
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropIndex(['department']);
            $table->dropIndex(['variant_group']);
            $table->dropColumn(['department', 'variant_group', 'variant_label']);
        });
    }
};
