<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Stripe-shaped payment records behind the simulated gateway.
 *
 * `provider` is the customer-facing provider brand (stripe for card, ozow,
 * payfast), not the configured gateway driver; the driver is tracked in
 * metadata['payment_driver'].
 *
 * `provider_intent_id` / `client_secret` / `status` mirror Stripe's
 * PaymentIntent so a real driver can reconcile webhooks by intent id later.
 * Amounts are integer minor units (cents) and `idempotency_key` is unique,
 * exactly like Stripe's Idempotency-Key contract.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payment_intents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->string('provider', 30)->default('simulated');
            $table->string('provider_intent_id', 120)->unique();
            $table->string('client_secret', 255);
            $table->unsignedInteger('amount_cents');
            $table->unsignedInteger('amount_refunded_cents')->default(0);
            $table->string('currency', 3)->default('zar');
            $table->string('status', 40)->default('requires_confirmation');
            $table->string('idempotency_key', 120)->unique();
            $table->json('metadata')->nullable();
            $table->string('last_error')->nullable();
            $table->timestamp('confirmed_at')->nullable();
            $table->timestamp('refunded_at')->nullable();
            $table->timestamps();

            $table->index(['order_id', 'status']);
        });

        // Quick lookup for a future webhook and for order screens.
        Schema::table('orders', function (Blueprint $table) {
            $table->string('payment_intent_id', 120)->nullable()->after('payment_method');
            $table->index('payment_intent_id');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropIndex(['payment_intent_id']);
            $table->dropColumn('payment_intent_id');
        });

        Schema::dropIfExists('payment_intents');
    }
};
