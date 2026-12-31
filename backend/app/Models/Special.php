<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Special extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'start_date' => 'datetime',
            'end_date' => 'datetime',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function products(): BelongsToMany
    {
        return $this->belongsToMany(Product::class, 'product_special')
            ->withPivot('special_price')
            ->withTimestamps();
    }

    /** Only products that are active and available in at least one store. */
    public function scopeAvailableProducts(Builder $query): Builder
    {
        return $query->where('is_active', true)
            ->whereHas('storeProducts', function ($q) {
                $q->where('is_available', true);
            });
    }

    /** Attached products that can actually be sold right now, scoped to a store when given. */
    public function availableProducts(?int $storeId = null)
    {
        return $this->products()->availableProducts($storeId);
    }

    /** Does this sale have at least one sellable product? */
    public function hasAvailableProducts(?int $storeId = null): bool
    {
        return $this->availableProducts($storeId)->exists();
    }

    /** Owning store; null = chain-wide (developer-created). */
    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    /** The banner that fronts this sale, if one is linked. */
    public function banner(): HasOne
    {
        return $this->hasOne(BannerCreative::class);
    }

    /** Active right now: flag on and within the date window. */
    public function scopeActiveWindow($query)
    {
        $now = now();

        return $query->where('is_active', true)
            ->where('start_date', '<=', $now)
            ->where('end_date', '>=', $now);
    }

    /** Active and still has sellable products — hide/pause empty offers. */
    public function scopeActiveAndSellable($query)
    {
        return $query->activeWindow()->has('availableProducts');
    }
}
