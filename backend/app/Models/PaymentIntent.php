<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * `provider` is the customer-facing provider brand chosen on the order
 * (stripe for card, ozow, payfast), never the configured gateway driver.
 * The execution driver is recorded in metadata['payment_driver'].
 *
 * Legacy rows may still store `simulated` in `provider`. Reads resolve the
 * brand from metadata['payment_provider'] or the order's stored payment method
 * when that is unambiguous; otherwise the legacy value is preserved rather
 * than mislabelled. Future webhook/reconciliation code should use
 * resolvedProvider() (also exposed through the `provider` accessor).
 */
class PaymentIntent extends Model
{
    public const LEGACY_PROVIDER = 'simulated';

    /** @var array<int, string> */
    public const KNOWN_PROVIDERS = ['stripe', 'ozow', 'payfast'];

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'amount_cents' => 'integer',
            'metadata' => 'array',
            'confirmed_at' => 'datetime',
            'refunded_at' => 'datetime',
        ];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    /**
     * Resolve the customer-facing provider without mutating the stored row.
     *
     * Legacy `simulated` rows are only relabelled when metadata or the related
     * order points to one unambiguous known provider. Conflicting or missing
     * evidence keeps the legacy value so callers never mislabel a payment.
     */
    public function resolvedProvider(): ?string
    {
        return $this->resolveProviderValue($this->attributes['provider'] ?? null);
    }

    public function getProviderAttribute(mixed $value): ?string
    {
        return $this->resolveProviderValue($value);
    }

    private function resolveProviderValue(mixed $value): ?string
    {
        $raw = is_string($value) ? $value : null;
        if ($raw !== self::LEGACY_PROVIDER) {
            return $raw;
        }

        $metadata = $this->metadata;
        $metadataProvider = is_array($metadata) ? ($metadata['payment_provider'] ?? null) : null;
        if (! is_string($metadataProvider) || ! in_array($metadataProvider, self::KNOWN_PROVIDERS, true)) {
            $metadataProvider = null;
        }

        $orderProvider = $this->relationLoaded('order')
            ? $this->getRelation('order')?->paymentProvider()
            : $this->order?->paymentProvider();
        if (! is_string($orderProvider) || ! in_array($orderProvider, self::KNOWN_PROVIDERS, true)) {
            $orderProvider = null;
        }

        if ($metadataProvider !== null && $orderProvider !== null && $metadataProvider !== $orderProvider) {
            return $raw;
        }

        return $metadataProvider ?? $orderProvider ?? $raw;
    }
}
