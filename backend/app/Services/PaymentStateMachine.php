<?php

namespace App\Services;

use App\Enums\PaymentStatus;
use App\Enums\TransactionDirection;
use App\Enums\TransactionType;
use App\Models\Order;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class PaymentStateMachine
{
    private static array $transitions = [];

    private bool $recordTransaction = true;

    private static function map(): array
    {
        if (! empty(self::$transitions)) {
            return self::$transitions;
        }

        self::$transitions = [
            PaymentStatus::Pending->value => [PaymentStatus::Paid->value],
            PaymentStatus::Paid->value => [PaymentStatus::Refunded->value],
            PaymentStatus::Refunded->value => [],
        ];

        return self::$transitions;
    }

    public function canTransition(PaymentStatus $from, PaymentStatus $to): bool
    {
        $allowed = self::map()[$from->value] ?? [];

        return in_array($to->value, $allowed, true);
    }

    public function transition(Order $order, PaymentStatus $to, ?User $actor = null, ?float $amount = null): void
    {
        $from = $order->payment_status;

        if ($from === $to) {
            throw new InvalidArgumentException("Payment is already in status: {$to->value}");
        }

        if (! $this->canTransition($from, $to)) {
            throw new InvalidArgumentException(
                "Cannot transition payment from {$from->value} to {$to->value}"
            );
        }

        // Status and ledger commit together: an order must never read as Paid
        // while its financial audit row is missing.
        DB::transaction(function () use ($order, $to, $actor, $from, $amount) {
            // Compare-and-swap on the persisted row, mirroring
            // OrderStateMachine: even a caller that forgot to lock the order
            // cannot double-apply the transition (and its ledger row) from a
            // stale model.
            $transitioned = Order::whereKey($order->getKey())
                ->where('payment_status', $from->value)
                ->update(['payment_status' => $to->value, 'updated_at' => now()]);

            if ($transitioned !== 1) {
                throw new InvalidArgumentException(
                    "Payment status changed concurrently; cannot transition from {$from->value} to {$to->value}"
                );
            }

            $order->payment_status = $to;
            $order->syncOriginalAttribute('payment_status');

            if ($this->recordTransaction) {
                $type = $to === PaymentStatus::Paid ? TransactionType::Payment : TransactionType::Refund;
                $direction = $to === PaymentStatus::Paid ? TransactionDirection::Debit : TransactionDirection::Credit;

                Transaction::create([
                    'order_id' => $order->id,
                    'user_id' => $actor?->id ?? $order->customer_id,
                    'direction' => $direction->value,
                    'amount' => $amount ?? $order->total,
                    'type' => $type->value,
                    'payout_status' => null,
                    'metadata' => ['from' => $from->value, 'to' => $to->value],
                ]);
            }
        });
    }
}
