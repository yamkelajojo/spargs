<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Payment intents created before `provider` became the customer-facing brand
 * can still store the old driver value `simulated`.
 *
 * Backfill only rows where the actual provider is unambiguous: either the
 * metadata snapshot has a known provider and agrees with the order method (or
 * the order method is unavailable), or metadata is missing and the order's
 * stored payment method maps to a known provider. Conflicting or unknown
 * evidence is left untouched as `simulated` so no record is mislabelled.
 *
 * Also move the column default to `stripe` for databases created while the
 * old `simulated` default was in place.
 */
return new class extends Migration
{
    private const KNOWN_PROVIDERS = ['stripe', 'ozow', 'payfast'];

    private const METHOD_PROVIDERS = [
        'card' => 'stripe',
        'ozow' => 'ozow',
        'payfast' => 'payfast',
    ];

    public function up(): void
    {
        $lastId = 0;

        do {
            $rows = DB::table('payment_intents as pi')
                ->leftJoin('orders as o', 'o.id', '=', 'pi.order_id')
                ->where('pi.provider', 'simulated')
                ->where('pi.id', '>', $lastId)
                ->orderBy('pi.id')
                ->limit(200)
                ->get([
                    'pi.id',
                    'pi.metadata',
                    'o.payment_method as order_payment_method',
                ]);

            foreach ($rows as $row) {
                $lastId = (int) $row->id;
                $resolved = $this->resolveProvider($row->metadata, $row->order_payment_method);
                if ($resolved === null) {
                    continue;
                }

                DB::table('payment_intents')
                    ->where('id', $row->id)
                    ->where('provider', 'simulated')
                    ->update(['provider' => $resolved]);
            }
        } while ($rows->count() === 200);

        Schema::table('payment_intents', function (Blueprint $table) {
            $table->string('provider', 30)->default('stripe')->change();
        });
    }

    public function down(): void
    {
        // Backfilled provider values are not reverted: once canonical, the
        // previous ambiguous `simulated` marker cannot be reconstructed safely.
        Schema::table('payment_intents', function (Blueprint $table) {
            $table->string('provider', 30)->default('simulated')->change();
        });
    }

    private function resolveProvider(mixed $metadata, ?string $orderPaymentMethod): ?string
    {
        $decoded = is_string($metadata) ? json_decode($metadata, true) : $metadata;
        $metadataProvider = is_array($decoded) ? ($decoded['payment_provider'] ?? null) : null;
        if (! is_string($metadataProvider) || ! in_array($metadataProvider, self::KNOWN_PROVIDERS, true)) {
            $metadataProvider = null;
        }

        $orderProvider = $orderPaymentMethod !== null
            ? (self::METHOD_PROVIDERS[$orderPaymentMethod] ?? null)
            : null;

        if ($metadataProvider !== null && $orderProvider !== null && $metadataProvider !== $orderProvider) {
            return null;
        }

        return $metadataProvider ?? $orderProvider;
    }
};
