<?php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Models\Order;

/**
 * Keep cart contents when placement is rejected or immediately cancelled.
 * Once an order is accepted, clear its lines even if dispatch must retry: the
 * order already exists and retaining the same cart would invite duplicates.
 */
class OrderCartPolicy
{
    public function shouldClearAfterPlacement(Order $order): bool
    {
        return $order->status !== OrderStatus::Cancelled;
    }
}
