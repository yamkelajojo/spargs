<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Catalogue search is a shopper's first navigation tool: it must match more
 * than a single substring and put the most relevant item first, not the one
 * with the lowest sort_order.
 */
class ProductSearchRankingTest extends TestCase
{
    use RefreshDatabase;

    private Category $bakery;

    private Category $pantry;

    protected function setUp(): void
    {
        parent::setUp();

        $this->bakery = Category::create(['name' => 'Bakery', 'slug' => 'search-bakery']);
        $this->pantry = Category::create(['name' => 'Pantry', 'slug' => 'search-pantry']);
    }

    private function makeProduct(string $name, string $slug, array $extra = []): Product
    {
        $product = new Product([
            'category_id' => $this->pantry->id,
            'name' => $name,
            'slug' => $slug,
            'price' => 10,
            'is_active' => true,
            'department' => 'grocery',
            ...$extra,
        ]);
        $product->unit = 'each';
        $product->save();

        return $product;
    }

    /** @return list<string> */
    private function search(string $term): array
    {
        return collect($this->getJson('/api/products?search='.urlencode($term).'&per_page=100')->assertOk()->json('data'))
            ->pluck('name')
            ->all();
    }

    public function test_exact_name_beats_prefix_beats_phrase_beats_tag_only(): void
    {
        $this->makeProduct('Spice Mix', 'spice-mix', ['tags' => ['rice']]);
        $this->makeProduct('Basmati Rice 2kg', 'basmati-rice');
        $this->makeProduct('Rice Cakes', 'rice-cakes');
        $this->makeProduct('Rice', 'rice-plain');

        $this->assertSame(
            ['Rice', 'Rice Cakes', 'Basmati Rice 2kg', 'Spice Mix'],
            $this->search('rice'),
        );
    }

    public function test_every_word_must_match_somewhere(): void
    {
        $this->makeProduct('Coconut Milk 1L', 'coconut-milk');
        $this->makeProduct('Coconut Oil 500ml', 'coconut-oil');

        $this->assertSame(['Coconut Milk 1L'], $this->search('coconut milk'));
    }

    public function test_it_matches_descriptions_and_category_names_too(): void
    {
        $described = $this->makeProduct('Honey Oats', 'honey-oats', ['description' => 'Great with rooibos tea']);
        $category = $this->makeProduct('Rooibos Loaf', 'rooibos-loaf', ['category_id' => $this->bakery->id]);
        $this->bakery->update(['name' => 'Rooibos Corner']);

        $names = $this->search('rooibos');

        $this->assertContains($described->name, $names);
        $this->assertContains($category->name, $names);
    }

    public function test_inactive_products_never_match(): void
    {
        $this->makeProduct('Rice', 'rice-active');
        $this->makeProduct('Rice Hidden', 'rice-hidden', ['is_active' => false]);

        $this->assertSame(['Rice'], $this->search('rice'));
    }

    public function test_an_unknown_term_returns_nothing(): void
    {
        $this->makeProduct('Rice', 'rice-plain');

        $this->assertSame([], $this->search('zzzznothing'));
    }
}
