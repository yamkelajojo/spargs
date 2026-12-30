<?php

namespace Tests\Feature;

use App\Contracts\Payments\PaymentGateway;
use App\Services\Payments\SimulatedPaymentGateway;
use Tests\TestCase;

class PaymentGatewayConfigTest extends TestCase
{
    public function test_simulated_driver_is_the_default_gateway(): void
    {
        config(['payments.default' => 'simulated']);
        $this->app->forgetInstance(PaymentGateway::class);

        $this->assertInstanceOf(SimulatedPaymentGateway::class, $this->app->make(PaymentGateway::class));
    }

    public function test_unsupported_gateway_driver_fails_with_an_actionable_configuration_error(): void
    {
        config(['payments.default' => 'ozow']);
        $this->app->forgetInstance(PaymentGateway::class);

        $this->expectException(\LogicException::class);
        $this->expectExceptionMessage('Unsupported PAYMENT_GATEWAY driver [ozow]. Set PAYMENT_GATEWAY=simulated');

        $this->app->make(PaymentGateway::class);
    }

    public function test_configuration_does_not_expose_live_ozow_or_payfast_drivers(): void
    {
        $drivers = config('payments.drivers');

        $this->assertArrayHasKey('stripe', $drivers);
        $this->assertArrayNotHasKey('ozow', $drivers);
        $this->assertArrayNotHasKey('payfast', $drivers);
    }
}
