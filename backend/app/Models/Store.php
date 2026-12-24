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
            'services' => 'array',
            'is_active' => 'boolean',
            'services' => 'array',
            'is_24_hour' => 'boolean',
            'supports_delivery' => 'boolean',
            'supports_pickup' => 'boolean',
            'fuel_station_config' => 'array',
            'last_service_sync' => 'datetime',
        ];
    }

    public function offersService(string $service): bool
    {
        // The services column defaults to an empty array, which means "not
        // configured yet" - the store still offers the core grocery service.
        $services = $this->services;
        if (empty($services)) {
            $services = ['grocery'];
        }

        return in_array($service, $services, true);
    }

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

    public function fuelPrices(): HasMany
    {
        return $this->hasMany(FuelPrice::class);
    }
}
