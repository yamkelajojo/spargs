<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Search telemetry: a signed-in shopper's searches are stored (with how many
 * results they found) so the analytics can name terms that found nothing.
 * Guests are never stored, and category taps are not searches.
 */
class SearchTrackingTest extends TestCase
{
    use RefreshDatabase;

    private User $customer;

    protected function setUp(): void
    {
        parent::setUp();

        $this->customer = User::create([
            'name' => 'Shopper', 'email' => 'shopper-search@example.com', 'password' => bcrypt('password'),
            'role' => 'customer', 'is_active' => true,
        ]);
    }

    public function test_a_zero_result_search_is_recorded_as_such(): void
    {
        $this->actingAs($this->customer)
            ->postJson('/api/tracking/search', ['query' => 'dragonfruit', 'results_count' => 0])
            ->assertOk();

        // result_count 0 IS the zero-result signal the analytics groups on.
        $this->assertDatabaseHas('user_tracking_events', [
            'customer_id' => $this->customer->id, 'event_type' => 'search',
            'search_query' => 'dragonfruit', 'result_count' => 0,
        ]);
    }

    public function test_a_search_with_results_records_the_count(): void
    {
        $this->actingAs($this->customer)
            ->postJson('/api/tracking/search', ['query' => 'rice', 'results_count' => 12])
            ->assertOk();

        $this->assertDatabaseHas('user_tracking_events', [
            'customer_id' => $this->customer->id, 'event_type' => 'search',
            'search_query' => 'rice', 'result_count' => 12,
        ]);
    }

    public function test_guests_are_never_stored(): void
    {
        $this->postJson('/api/tracking/search', ['query' => 'rice', 'results_count' => 3])->assertOk();

        $this->assertDatabaseCount('user_tracking_events', 0);
    }

    public function test_category_filter_taps_are_not_counted_as_searches(): void
    {
        $this->actingAs($this->customer)
            ->postJson('/api/tracking/search', ['query' => 'category:Bakery', 'results_count' => 8])
            ->assertOk();

        $this->assertDatabaseCount('user_tracking_events', 0);
    }
}
