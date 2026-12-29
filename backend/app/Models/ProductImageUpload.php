<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProductImageUpload extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'cutout_metadata' => 'array',
            'published_product_ids' => 'array',
            'expires_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
