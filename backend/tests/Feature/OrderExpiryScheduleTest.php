<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Artisan;
use Tests\TestCase;

class OrderExpiryScheduleTest extends TestCase
{
    public function test_expire_unpaid_card_command_is_scheduled_every_minute(): void
    {
        Artisan::call('schedule:list', ['--json' => true]);
        $events = json_decode(Artisan::output(), true, flags: JSON_THROW_ON_ERROR);
        $event = collect($events)->first(fn (array $event) => str_contains($event['command'], 'orders:expire-unpaid-card'));

        $this->assertNotNull($event, 'The unpaid-order expiry command is not registered in the scheduler.');
        $this->assertSame('* * * * *', $event['expression']);
    }

    public function test_dispatch_retry_sweeper_is_scheduled(): void
    {
        Artisan::call('schedule:list', ['--json' => true]);
        $events = json_decode(Artisan::output(), true, flags: JSON_THROW_ON_ERROR);
        $event = collect($events)->first(fn (array $event) => $event['command'] === 'dispatch-retry-sweeper');

        $this->assertNotNull($event, 'The dispatch-retry-sweeper is not registered in the scheduler.');
        $this->assertSame('*/5 * * * *', $event['expression']);
    }
}
