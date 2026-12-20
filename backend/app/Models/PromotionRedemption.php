<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * One row per order that consumed a promotion. used_count only moves with
 * these rows: +1 when the order is placed, -1 when it is cancelled, so an
 * abandoned checkout can never burn a use.
 */
class PromotionRedemption extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'discount_cents' => 'integer',
            'released_at' => 'datetime',
        ];
    }

    public function promotion(): BelongsTo
    {
        return $this->belongsTo(Promotion::class);
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'customer_id');
    }
}
