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
            'tags' => 'array',
            'is_featured' => 'boolean',
            'is_active' => 'boolean',
            'age_restricted' => 'boolean',
            'sort_order' => 'integer',
            'department' => 'string', // grocery|nxiba|fuel|homeware
            'express_available' => 'boolean',
            'data_source' => 'string', // placeholder|real
            'mg_per_serving' => 'decimal:2', // deprecated
            'servings_per_pack' => 'integer', // deprecated
        ];
    }

    protected $fillable = [
        'category_id', 'name', 'slug', 'description', 'price', 'sale_price',
        'image', 'images', 'tags', 'unit', 'is_featured', 'is_active', 'sort_order',
        'department', 'variant_group', 'variant_label', 'express_available', 'data_source',
        'mg_per_serving', 'servings_per_pack',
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

    public function scopePlaceholder(Builder $query): Builder
    {
        return $query->where('data_source', 'placeholder');
    }

    public function scopeReal(Builder $query): Builder
    {
        return $query->where('data_source', 'real');
    }
}
