<?php

namespace App\Services;

use App\Enums\EventType;
use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\User;
use App\Jobs\RetryDispatch;

class CardOrderActivation
{
    public function __construct(
        private OrderStateMachine $stateMachine,
        private DispatchService $dispatch,
        private DispatchPolicy $dispatchPolicy,
        private OrderCartPolicy $cartPolicy,
    ) {}

    public function activate(Order $order, User $customer): Order
    {
        $order = Order::whereKey($order->getKey())->lockForUpdate()->firstOrFail();
        if ($order->status !== OrderStatus::Pending) {
            return $order;
        }

        $this->stateMachine->transition($order, OrderStatus::Confirmed, $customer, [
            'event_type' => EventType::OrderPlaced->value,
            'source' => 'payment',
        ]);

        if ($order->fulfilment_method === 'pickup') {
            $this->clearCart($order, $customer);
            return $order->fresh();
        }

        $result = $this->dispatch->dispatch($order->fresh());
        if ($result['status'] === 'retrying') {
            RetryDispatch::dispatch($order->fresh())
                ->delay(now()->addSeconds($this->dispatchPolicy->retryIntervalSeconds()));
        }

        if ($result['status'] === 'assigned' || $result['status'] === 'retrying') {
            $this->clearCart($order, $customer);
        }

        return $order->fresh();
    }

    private function clearCart(Order $order, User $customer): void
    {
        if ($this->cartPolicy->shouldClearAfterPlacement($order)) {
            $customer->cartItems()->whereIn('product_id', $order->items()->pluck('product_id'))->delete();
        }
    }
}
