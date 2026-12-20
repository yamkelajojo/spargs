<?php

namespace App\Enums;

enum OrderStatus: string
{
    case Pending = 'pending';
    case Confirmed = 'confirmed';
    case Retrying = 'retrying';
    case Preparing = 'preparing';
    // Pickup fulfilment only: store has packed the order, customer can collect.
    case Ready = 'ready';
    case OutForDelivery = 'out_for_delivery';
    case Delivered = 'delivered';
    case Cancelled = 'cancelled';

    /**
     * Statuses in which an order is waiting for (or retrying) rider
     * assignment. Every dispatch/claim path must agree on this set.
     *
     * @return list<self>
     */
    public static function dispatchable(): array
    {
        return [self::Confirmed, self::Retrying];
    }

    /**
     * Statuses that count as an active delivery against a rider's
     * concurrency cap.
     *
     * @return list<self>
     */
    public static function activeForRider(): array
    {
        return [self::Confirmed, self::Preparing, self::OutForDelivery];
    }
}
