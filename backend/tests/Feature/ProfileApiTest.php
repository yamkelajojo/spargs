<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

/**
 * Profile contract: a customer's identity (name/email/phone) is fixed at
 * registration - attempts are 422 profile_locked. Staff accounts may still
 * change their email, which resets verification (they must re-verify the new
 * address). The response is the bare user JSON (no envelope).
 */
class ProfileApiTest extends TestCase
{
    use RefreshDatabase;

    private User $customer;

    protected function setUp(): void
    {
        parent::setUp();

        $this->customer = User::factory()->create([
            'role' => UserRole::Customer,
            'email' => 'profile-original@example.com',
            'email_verified_at' => now(),
        ]);
    }

    public function test_customer_identity_is_locked_after_registration(): void
    {
        $this->actingAs($this->customer)
            ->putJson('/api/profile', ['name' => 'New Name', 'phone' => '+27 82 111 2222'])
            ->assertStatus(422)
            ->assertJsonPath('reason', 'profile_locked');

        $fresh = $this->customer->fresh();
        $this->assertNotSame('New Name', $fresh->name);
        $this->assertNotSame('+27 82 111 2222', $fresh->phone);
        $this->assertNotNull($fresh->email_verified_at);
    }

    public function test_changing_email_resets_verification(): void
    {
        $this->actingAs($this->staff())
            ->putJson('/api/profile', ['email' => 'profile-new@example.com'])
            ->assertStatus(200)
            ->assertJsonPath('email', 'profile-new@example.com');

        $fresh = $this->staff()->fresh();
        $this->assertNull($fresh->email_verified_at);
    }

    public function test_keeping_the_same_email_keeps_verification(): void
    {
        $this->actingAs($this->customer)
            ->putJson('/api/profile', ['email' => 'profile-original@example.com'])
            ->assertStatus(200);

        $this->assertNotNull($this->customer->fresh()->email_verified_at);
    }

    public function test_email_conflicts_are_422(): void
    {
        User::factory()->create(['role' => UserRole::Customer, 'email' => 'taken@example.com']);

        $this->actingAs($this->customer)
            ->putJson('/api/profile', ['email' => 'taken@example.com'])
            ->assertStatus(422);
    }

    public function test_changing_email_sends_a_new_verification_email(): void
    {
        Notification::fake();

        $this->actingAs($this->staff())
            ->putJson('/api/profile', ['email' => 'profile-second@example.com'])
            ->assertStatus(200);

        Notification::assertSentTo($this->staff()->fresh(), VerifyEmail::class);
    }

    public function test_unchanged_email_sends_no_verification_email(): void
    {
        Notification::fake();

        $this->actingAs($this->customer)
            ->putJson('/api/profile', ['email' => 'profile-original@example.com'])
            ->assertStatus(200);

        Notification::assertNothingSent();
    }

    private function staff(): User
    {
        return $this->staff ??= User::factory()->create([
            'role' => UserRole::StoreManager,
            'email' => 'profile-staff@example.com',
            'email_verified_at' => now(),
        ]);
    }

    private ?User $staff = null;

    public function test_role_is_not_mass_assignable(): void
    {
        $this->actingAs($this->customer)
            ->putJson('/api/profile', ['role' => 'developer'])
            ->assertStatus(200);

        $this->assertSame(UserRole::Customer, $this->customer->fresh()->role);
    }
}
