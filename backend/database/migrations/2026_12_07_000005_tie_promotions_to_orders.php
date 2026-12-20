<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Promotion redemptions used to be burned by POST /promotions/apply, which
 * has no order behind it: an abandoned checkout permanently consumed a use.
 * A redemption now belongs to the order that used the code, and cancelling
 * that order gives the use back.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->unsignedBigInteger('promotion_id')->nullable()->after('payment_method');
            $table->string('promotion_code', 50)->nullable()->after('promotion_id');
            $table->decimal('discount', 10, 2)->default(0)->after('delivery_fee');
            $table->index('promotion_id');
        });

        Schema::create('promotion_redemptions', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('promotion_id');
            $table->unsignedBigInteger('order_id')->unique();
            $table->unsignedBigInteger('customer_id');
            $table->unsignedInteger('discount_cents');
            $table->timestamp('released_at')->nullable();
            $table->timestamps();

            $table->index(['promotion_id', 'released_at']);
            $table->index('customer_id');
            $table->foreign('promotion_id')->references('id')->on('promotions')->cascadeOnDelete();
            $table->foreign('order_id')->references('id')->on('orders')->cascadeOnDelete();
            $table->foreign('customer_id')->references('id')->on('users')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('promotion_redemptions');

        Schema::table('orders', function (Blueprint $table) {
            $table->dropIndex(['promotion_id']);
            $table->dropColumn(['promotion_id', 'promotion_code', 'discount']);
        });
    }
};
