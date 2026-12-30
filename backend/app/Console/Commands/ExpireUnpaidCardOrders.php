<?php

namespace App\Console\Commands;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\Order;
use App\Services\OrderStateMachine;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class ExpireUnpaidCardOrders extends Command
{
    protected $signature = 'orders:expire-unpaid-card';

    protected $description = 'Cancel online checkout orders that were not paid within their checkout window';

    public function handle(OrderStateMachine $stateMachine): int
    {
        Order::whereIn('payment_method', \App\Enums\PaymentMethod::onlineValues())
            ->where('payment_status', PaymentStatus::Pending)
            ->where('status', OrderStatus::Pending)
            ->whereNotNull('checkout_expires_at')
            ->where('checkout_expires_at', '<=', now())
            ->orderBy('id')
            ->chunkById(100, function ($orders) use ($stateMachine) {
                foreach ($orders as $candidate) {
                    DB::transaction(function () use ($candidate, $stateMachine) {
                        $order = Order::whereKey($candidate->id)->lockForUpdate()->first();
                        if ($order === null || $order->status !== OrderStatus::Pending || $order->payment_status !== PaymentStatus::Pending) {
                            return;
                        }

                        $stateMachine->transition($order, OrderStatus::Cancelled, null, [
                            'reason' => 'Online payment window expired',
                            'source' => 'checkout_expiry',
                        ]);
                    });
                }
            });

        return self::SUCCESS;
    }
}
