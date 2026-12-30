<?php

namespace App\Enums;

enum PaymentMethod: string
{
    case Card = 'card';
    case Ozow = 'ozow';
    case PayFast = 'payfast';
    case CashOnDelivery = 'cash_on_delivery';

    public function requiresOnlinePayment(): bool
    {
        return $this !== self::CashOnDelivery;
    }

    public function provider(): ?string
    {
        return match ($this) {
            self::Card => 'stripe',
            self::Ozow => 'ozow',
            self::PayFast => 'payfast',
            self::CashOnDelivery => null,
        };
    }

    /** @return array<int, string> */
    public static function onlineValues(): array
    {
        return [self::Card->value, self::Ozow->value, self::PayFast->value];
    }
}
