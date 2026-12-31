<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Product extends Model
{
    use SoftDeletes, HasFactory;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'sale_price' => 'decimal:2',
            'images' => 'array',
            'cutout_metadata' => 'array',
            'tags' => 'array',
            'is_featured' => 'boolean',
            'is_active' => 'boolean',
            'age_restricted' => 'boolean',
            'sort_order' => 'integer',
            'department' => 'string', // grocery|nxiba|fuel|homeware
            'express_available' => 'boolean',
            'data_source' => 'string', // placeholder|real
        ];
    }

    protected $fillable = [
        'category_id', 'name', 'slug', 'description', 'price', 'sale_price',
        'image', 'images', 'tags', 'unit', 'is_featured', 'is_active', 'sort_order',
        'department', 'variant_group', 'variant_label', 'express_available', 'data_source', 'age_restricted',
        'sku', 'barcode', 'cutout_image', 'cutout_metadata',
    ];

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function storeProducts(): HasMany
    {
        return $this->hasMany(StoreProduct::class);
    }

    public function specials(): BelongsToMany
    {
        return $this->belongsToMany(Special::class, 'product_special')
            ->withPivot('special_price')
            ->withTimestamps();
    }

    public function orderItems(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function variants(): HasMany
    {
        return $this->hasMany(ProductVariant::class);
    }

    public function scopeGrocery(Builder $query): Builder
    {
        return $query->where('department', 'grocery');
    }

    public function scopeExpress(Builder $query): Builder
    {
        return $query->where('express_available', true);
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

    /**
     * Only products that are active and available in at least one store.
     *
     * When $storeId is given, availability is checked in that store only — so a
     * product stocked solely at Store B cannot be sold through Store A's sale.
     * The store itself must also be active.
     */
    public function scopeAvailableProducts(Builder $query, ?int $storeId = null): Builder
    {
        return $query->where('is_active', true)
            ->whereHas('storeProducts', function ($q) use ($storeId) {
                $q->where('is_available', true);
                if ($storeId !== null) {
                    $q->where('store_id', $storeId);
                }
                $q->whereHas('store', fn ($store) => $store->where('is_active', true));
            });
    }

    public function scopePlaceholder(Builder $query): Builder
    {
        return $query->where('data_source', 'placeholder');
    }

    public function scopeReal(Builder $query): Builder
    {
        return $query->where('data_source', 'real');
    }
}
