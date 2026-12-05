<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class MembershipTest extends TestCase
{
    use RefreshDatabase;

    private function payload(array $overrides = []): array
    {
        return array_merge([
            'name' => 'Naledi Mokoena',
            'email' => 'naledi@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'phone' => '+27 72 123 4567',
            'date_of_birth' => '1990-01-01',
        ], $overrides);
    }

    public function test_registration_requires_a_date_of_birth(): void
    {
        $response = $this->postJson('/api/auth/register', $this->payload([
            'date_of_birth' => null,
        ]));

        $response->assertStatus(422)
            ->assertJsonValidationErrors('date_of_birth');

        $this->assertDatabaseMissing('users', ['email' => 'naledi@example.com']);
    }

    public function test_under_18_registration_is_rejected(): void
    {
        $this->travelTo(Carbon::parse('2026-11-15 12:00:00'));

        $response = $this->postJson('/api/auth/register', $this->payload([
            'date_of_birth' => '2009-11-15', // 17 on the test date
        ]));

        $response->assertStatus(422)
            ->assertJsonValidationErrors('date_of_birth');

        $this->assertDatabaseMissing('users', ['email' => 'naledi@example.com']);
    }

    public function test_adult_registration_creates_an_active_membership(): void
    {
        $response = $this->postJson('/api/auth/register', $this->payload());

        $response->assertStatus(201)
            ->assertJsonPath('user.is_member', true)
            ->assertJsonStructure(['user' => ['membership_number', 'age_verified_at', 'membership_joined_at']]);

        $this->assertNotEmpty($response->json('user.membership_number'));

        $user = User::where('email', 'naledi@example.com')->firstOrFail();

        $this->assertMatchesRegularExpression('/^CC-\d{4}-[A-Z0-9]{6}$/', $user->membership_number);
        $this->assertNotNull($user->age_verified_at);
        $this->assertNotNull($user->membership_joined_at);
        $this->assertSame('1990-01-01', $user->date_of_birth->toDateString());
        $this->assertTrue($user->isMember());
        $this->assertSame(36, $user->age());
    }

    public function test_membership_numbers_are_unique_per_member(): void
    {
        $this->postJson('/api/auth/register', $this->payload([
            'email' => 'first@example.com',
        ]))->assertStatus(201);

        $this->postJson('/api/auth/register', $this->payload([
            'email' => 'second@example.com',
        ]))->assertStatus(201);

        $numbers = User::whereNotNull('membership_number')->pluck('membership_number');

        $this->assertCount(2, $numbers);
        $this->assertCount(2, $numbers->unique());
    }

    public function test_member_is_exactly_18_can_register(): void
    {
        $this->travelTo(Carbon::parse('2026-11-15 12:00:00'));

        $this->postJson('/api/auth/register', $this->payload([
            'date_of_birth' => '2008-11-15', // turns 18 on the test date
        ]))->assertStatus(201);

        $user = User::where('email', 'naledi@example.com')->firstOrFail();

        $this->assertTrue($user->isMember());
        $this->assertSame(18, $user->age());
    }

    public function test_non_member_users_are_not_treated_as_members(): void
    {
        $user = User::factory()->create([
            'role' => \App\Enums\UserRole::Customer,
        ]);

        $this->assertFalse($user->isMember());
        $this->assertNull($user->age());
    }
}
