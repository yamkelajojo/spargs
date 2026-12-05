<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Service extends Model
{
    use HasFactory;

    protected $fillable = ['name', 'key', 'description']; // key: grocery, express, nxiba, fuel, homeware

    public function stores(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->belongsToMany(\App\Models\Store::class, 'store_services')
            ->withPivot('config')
            ->withTimestamps();
    }
}
