<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Rider;
use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * A rider may register with a preferred store. The rider is still pending
 * (no approved_at) until that store's manager approves them.
 */
class RiderRegistrationTest extends TestCase
{
    use RefreshDatabase;

    private Store $store;

    protected function setUp(): void
    {
        parent::setUp();

        $this->store = Store::create([
            'name' => 'Register Store', 'slug' => 'register-store', 'address' => '1 Register Rd',
            'city' => 'Durban', 'province' => 'KZN', 'postal_code' => '4001',
            'phone' => '0310000011', 'latitude' => -29.85, 'longitude' => 31.02,
            'delivery_radius_km' => 10, 'is_active' => true,
        ]);
    }

    public function test_rider_registration_with_preferred_store_creates_pending_rider_for_that_store(): void
    {
        $response = $this->postJson('/api/auth/register/rider', [
            'name' => 'New Rider',
            'email' => 'newrider@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'store_id' => $this->store->id,
        ])->assertStatus(201);

        $rider = Rider::where('user_id', $response->json('user.id'))->firstOrFail();
        $this->assertSame($this->store->id, $rider->store_id);
        $this->assertNull($rider->approved_at);
        $this->assertSame(UserRole::Rider, User::find($response->json('user.id'))->role);
    }

    public function test_rider_registration_without_store_stays_unassigned(): void
    {
        $response = $this->postJson('/api/auth/register/rider', [
            'name' => 'Storeless Rider',
            'email' => 'storeless@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])->assertStatus(201);

        $rider = Rider::where('user_id', $response->json('user.id'))->firstOrFail();
        $this->assertNull($rider->store_id);
        $this->assertNull($rider->approved_at);
    }

    public function test_rider_registration_rejects_unknown_store(): void
    {
        $this->postJson('/api/auth/register/rider', [
            'name' => 'Bad Store Rider',
            'email' => 'badstore@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'store_id' => 999999,
        ])->assertStatus(422)->assertJsonValidationErrors('store_id');
    }
}
