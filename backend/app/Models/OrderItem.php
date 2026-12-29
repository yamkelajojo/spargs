<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrderItem extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    /**
     * Integer-cents mirrors of the decimal price columns (mobile contract).
     */
    protected $appends = ['unit_price_cents', 'total_price_cents'];

    public function getUnitPriceCentsAttribute(): int
    {
        return (int) round(((float) $this->unit_price) * 100);
    }

    public function getTotalPriceCentsAttribute(): int
    {
        return (int) round(((float) $this->total_price) * 100);
    }

    protected function casts(): array
    {
        return [
            'quantity' => 'integer',
            'unit_price' => 'decimal:2',
            'original_unit_price' => 'decimal:2',
            'discount_percent' => 'integer',
            'special_id' => 'integer',
            'total_price' => 'decimal:2',
            'product_snapshot' => 'array',
            'bought_at' => 'datetime',
            'department' => 'string', // grocery|nxiba|fuel|homeware
            'sku_snapshot' => 'string',
            'product_variant_id' => 'integer',
        ];
    }

    protected $fillable = [
        'order_id', 'product_id', 'store_product_id', 'quantity', 'unit_price', 'total_price',
        'discount_rule', 'special_id', 'original_unit_price', 'discount_percent', 'sale_name',
        'product_snapshot', 'bought_at', 'department', 'sku_snapshot', 'product_variant_id',
    ];

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function storeProduct(): BelongsTo
    {
        return $this->belongsTo(StoreProduct::class);
    }

    public function variant(): BelongsTo
    {
        return $this->belongsTo(\App\Models\ProductVariant::class, 'product_variant_id');
    }

    public function scopeGrocery(Builder $query): Builder
    {
        return $query->where('department', 'grocery');
    }

    public function scopeExpress(Builder $query): Builder
    {
        return $query->where('department', 'express');
    }

    public function scopeNxiba(Builder $query): Builder
    {
        return $query->where('department', 'nxiba');
    }

    public function scopeFuel(Builder $query): Builder
    {
        return $query->where('department', 'fuel');
    }

    public function scopeHomeware(Builder $query): Builder
    {
        return $query->where('department', 'homeware');
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('quantity', '>', 0);
    }
}
