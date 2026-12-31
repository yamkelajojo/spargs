<?php

namespace App\Providers;

use App\Events\OrderStatusChanged;
use App\Listeners\RefundCancelledCardOrder;
use Illuminate\Foundation\Support\Providers\EventServiceProvider as ServiceProvider;

class EventServiceProvider extends ServiceProvider
{
    /**
     * The event listener mappings for the application.
     *
     * @var array<string, array<int, string>>
     */
    protected $listen = [
        OrderStatusChanged::class => [
            RefundCancelledCardOrder::class,
        ],
    ];

    public function boot(): void
    {
        parent::boot();
    }
}
