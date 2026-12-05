<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class CartItem extends Model
{
    use SoftDeletes, HasFactory;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'quantity' => 'integer',
            'unit_price' => 'decimal:2',
            'service_group' => 'string', // main|nxiba
        ];
    }

    protected $fillable = [
        'user_id', 'store_id', 'product_id', 'quantity', 'unit_price',
        'service_group', 'product_variant_id',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(\App\Models\User::class);
    }

    public function store(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Store::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Product::class);
    }

    public function variant(): BelongsTo
    {
        return $this->belongsTo(\App\Models\ProductVariant::class, 'product_variant_id');
    }

    public function scopeMainGroup(Builder $query): Builder
    {
        return $query->where('service_group', 'main');
    }

    public function scopeNxibaGroup(Builder $query): Builder
    {
        return $query->where('service_group', 'nxiba');
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('quantity', '>', 0);
    }
}
