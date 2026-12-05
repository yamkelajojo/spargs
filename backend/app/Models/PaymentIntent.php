<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PaymentIntent extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'amount_cents' => 'integer',
            'status' => 'string', // pending|succeeded|failed|refunded
        ];
    }

    protected $fillable = [
        'order_id', 'provider', 'provider_intent_id', 'client_secret',
        'amount_cents', 'currency', 'status', 'idempotency_key', 'metadata',
    ];

    public function order(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Order::class);
    }
}
