<?php

namespace App\Listeners;

use App\Enums\PaymentStatus;
use App\Events\OrderStatusChanged;
use App\Models\Order;
use App\Models\PaymentIntent;
use App\Services\PaymentService;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

/** Keep a captured online payment from remaining charged after order cancellation. */
class RefundCancelledCardOrder
{
    public function __construct(private PaymentService $payments) {}

    public function handle(OrderStatusChanged $event): void
    {
        if ($event->newStatus !== 'cancelled') {
            return;
        }

        DB::transaction(function () use ($event): void {
            // Re-read under lock so a duplicate delivery of this event cannot
            // refund the same intent twice.
            $order = Order::whereKey($event->order->id)->lockForUpdate()->firstOrFail();
            if (! $order->requiresOnlinePayment() || $order->payment_status !== PaymentStatus::Paid) {
                return;
            }

            $intent = PaymentIntent::where('order_id', $order->id)
                ->whereIn('status', ['succeeded', 'partially_refunded'])
                ->latest('id')->first();
            if ($intent === null) {
                throw new InvalidArgumentException("Paid online order {$order->id} cannot be cancelled without a refundable payment intent.");
            }

            $this->payments->refund($intent, null, $order->customer);
        });
    }
}
