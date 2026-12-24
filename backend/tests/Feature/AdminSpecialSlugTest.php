<?php

namespace Tests\Feature;

use App\Models\Special;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Discount slugs are the system's business, not the operator's: the admin form
 * no longer asks for one. Creation derives it from the title, collisions get a
 * suffix, and editing never silently breaks existing public links.
 */
class AdminSpecialSlugTest extends TestCase
{
    use RefreshDatabase;

    private User $developer;

    protected function setUp(): void
    {
        parent::setUp();

        $this->developer = User::create([
            'name' => 'Dev', 'email' => 'slug-dev@example.com', 'password' => bcrypt('password'),
            'role' => 'developer', 'is_active' => true,
        ]);
    }

    private function payload(array $extra = []): array
    {
        return [
            'title' => 'Spring Freshness',
            'start_date' => '2026-12-01',
            'end_date' => '2026-12-31',
            ...$extra,
        ];
    }

    public function test_creating_a_discount_without_a_slug_derives_it_from_the_title(): void
    {
        $this->actingAs($this->developer)
            ->postJson('/api/admin/specials', $this->payload())
            ->assertCreated()
            ->assertJsonPath('data.slug', 'spring-freshness');
    }

    public function test_colliding_titles_get_a_unique_suffix(): void
    {
        Special::create([
            'title' => 'Spring Freshness', 'slug' => 'spring-freshness',
            'start_date' => now(), 'end_date' => now()->addWeek(), 'is_active' => true,
        ]);

        $this->actingAs($this->developer)
            ->postJson('/api/admin/specials', $this->payload())
            ->assertCreated()
            ->assertJsonPath('data.slug', 'spring-freshness-2');
    }

    public function test_editing_the_title_keeps_the_existing_slug(): void
    {
        $special = Special::create([
            'title' => 'Spring Freshness', 'slug' => 'spring-freshness',
            'start_date' => now(), 'end_date' => now()->addWeek(), 'is_active' => true,
        ]);

        $this->actingAs($this->developer)
            ->putJson("/api/admin/specials/{$special->id}", ['title' => 'Spring Freshness Extended'])
            ->assertOk()
            ->assertJsonPath('data.slug', 'spring-freshness')
            ->assertJsonPath('data.title', 'Spring Freshness Extended');
    }
}
