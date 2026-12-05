<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class StoreProduct extends Model
{
    use SoftDeletes, HasFactory;

    protected $guarded = ['id'];

    protected $table = 'store_product';

    protected function casts(): array
    {
        return [
            'stock_quantity' => 'integer',
            'reserved_quantity' => 'integer',
            'is_available' => 'boolean',
            'price_override' => 'decimal:2',
            'product_variant_id' => 'integer',
        ];
    }

    protected $fillable = [
        'store_id', 'product_id', 'stock_quantity', 'reserved_quantity',
        'is_available', 'price_override', 'product_variant_id',
    ];

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function variant(): BelongsTo
    {
        return $this->belongsTo(\App\Models\ProductVariant::class, 'product_variant_id');
    }

    public function scopeAvailable(Builder $query): Builder
    {
        return $query->where('stock_quantity', '>', 0)
            ->where('is_available', true)
            ->where(function ($q) {
                $q->whereNull('reserved_quantity')
                  ->orWhere('reserved_quantity', '<', \DB::raw('stock_quantity'));
            });
    }
}
