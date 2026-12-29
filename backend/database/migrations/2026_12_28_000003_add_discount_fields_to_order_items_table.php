<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('order_items', function (Blueprint $table) {
            $table->string('discount_rule', 20)->nullable()->after('unit_price');
            $table->unsignedBigInteger('special_id')->nullable()->after('discount_rule');
            $table->decimal('original_unit_price', 10, 2)->nullable()->after('special_id');
            $table->unsignedTinyInteger('discount_percent')->nullable()->after('original_unit_price');
            $table->string('sale_name', 255)->nullable()->after('discount_percent');
            $table->index('special_id');
        });
    }

    public function down(): void
    {
        Schema::table('order_items', function (Blueprint $table) {
            $table->dropIndex(['special_id']);
            $table->dropColumn([
                'discount_rule', 'special_id', 'original_unit_price', 'discount_percent', 'sale_name',
            ]);
        });
    }
};
