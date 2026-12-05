<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FuelPrice extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'price_cents' => 'integer',
            'effective_at' => 'datetime',
            'grade' => 'string', // petrol_93|petrol_95|diesel|paraffin
        ];
    }

    protected $fillable = [
        'store_id', 'grade', 'price_cents', 'effective_at',
    ];

    public function store(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Store::class);
    }
}
