<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Store extends Model
{
    use SoftDeletes, HasFactory;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'latitude' => 'decimal:7',
            'longitude' => 'decimal:7',
            'delivery_radius_km' => 'decimal:2',
            'trading_hours' => 'array',
            'is_active' => 'boolean',
            'services' => 'array',
            'is_24_hour' => 'boolean',
            'supports_delivery' => 'boolean',
            'supports_pickup' => 'boolean',
            'fuel_station_config' => 'array',
            'last_service_sync' => 'datetime',
        ];
    }

    protected $fillable = [
        'owner_id', 'name', 'slug', 'address', 'latitude', 'longitude',
        'delivery_radius_km', 'trading_hours', 'is_active',
        'services', 'is_24_hour', 'supports_delivery', 'supports_pickup',
        'fuel_station_config', 'last_service_sync',
    ];

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    public function staff(): HasMany
    {
        return $this->hasMany(StoreStaff::class);
    }

    public function storeProducts(): HasMany
    {
        return $this->hasMany(StoreProduct::class);
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    public function riders(): HasMany
    {
        return $this->hasMany(Rider::class);
    }

    /**
     * Services enabled for this store (via pivot store_services).
     */
    public function enabledServices(): BelongsToMany
    {
        return $this->belongsToMany(Service::class, 'store_services')
            ->withPivot('config')
            ->withTimestamps();
    }

    /**
     * Fuel prices for this store.
     */
    public function fuelPrices(): HasMany
    {
        return $this->hasMany(FuelPrice::class);
    }

    /**
     * Scope to stores supporting a specific service.
     */
    public function scopeWithService(Builder $query, string $service): Builder
    {
        return $query->whereHas('enabledServices', function ($q) use ($service) {
            $q->where('service', $service);
        });
    }

    /**
     * Kokstad hub shortcut (launch store).
     */
    public function scopeKokstadHub(Builder $query): Builder
    {
        return $query->where('slug', 'kokstad');
    }
}
