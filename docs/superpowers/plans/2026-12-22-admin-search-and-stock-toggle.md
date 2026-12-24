# Admin Search Palette + Stock Status Toggle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a keyboard-first admin search palette (orders, products with their orders, riders, people, specials, stores) plus an In stock / Out of stock toggle with confirmation on the inventory page.

**Architecture:** One role-scoped backend GET /api/admin/search returns grouped results in a single round-trip; a self-contained AdminCommandPalette component in the admin nav renders tabs, colour-accented groups and keyboard navigation, with a ProductQuickView modal so product results never leave the admin area. The inventory toggle reuses the existing store-inventory PATCH endpoint behind a confirmation modal.

**Tech Stack:** Laravel 11 (PHP 8.4, SQLite dev / MySQL prod), Next.js 15 App Router, React 19, TanStack Query, motion.dev, Tailwind v4, Vitest + React Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-22-admin-search-and-stock-toggle-design.md`

## Global Constraints

- Authorization matrix (from the spec): Orders and Riders = own store for staff, all stores for developer; Riders additionally include unassigned; Products = whole catalogue with per-store availability; Specials = developer/store_owner/store_manager, own store; People and Stores = developer only. Groups a role cannot open in admin are returned empty.
- Store scoping: `app(StoreContext::class)->resolve($user)` for non-developers; a developer must never hit the 403 and sees chain-wide results (no `store_id` parameter in v1).
- Palette results never navigate outside `/admin` (product results open a modal).
- No inventory counting anywhere: the toggle only flips `StoreProduct.is_available`; the numeric stock editor and ordering pipeline stay untouched.
- SQL must work on SQLite and MySQL: LIKE escaping uses `ESCAPE '|'`, no MySQL-only functions.
- Follow the Spargs design system (`frontend/src/brand/tokens.ts`), reuse `@/components/ui/modal`, `@/components/icons`, `sonner` toasts.
- Each task ends green and committed on its own.

## Review Focus

Inputs/conditions the spec implies but no happy-path test covers; each has a test in the owning task.

1. Search text containing `%`, `_` or `|` - must be matched literally, not as LIKE wildcards (Task 1).
2. A manager searching an order or rider that belongs to another store - must never appear (Tasks 1–2).
3. Typing fast: a late response for an older query - must never be shown as the results of the newer query (Task 3).
4. A product with no orders expanded - honest "No orders yet" line, never an endless spinner (Task 4).
5. Closing the palette or the product modal with Esc/backdrop - overlay gone and body scroll restored, including when both are open (Task 4).
6. Marking a product out of stock while reserved stock exists - the toggle still succeeds or surfaces the API error, and the badge reflects the refetched truth (Task 6).

---

## Task 1: Backend search endpoint - orders and products

**Files:**
- Create: `backend/app/Http/Controllers/Api/Admin/SearchController.php`
- Modify: `backend/routes/api.php` (inside the staff group that starts at the `// Rider roster` comment, ~line 130)
- Test: `backend/tests/Feature/AdminSearchTest.php`

**Interfaces:**
- Consumes: `App\Services\StoreContext::resolve(User $user): Store` (aborts 403 for developer without store_id - never call it for developers), `App\Enums\UserRole`.
- Produces: `GET /api/admin/search?q=` → `{ "data": { "query": string, "orders": { "total": int, "items": [{ "id", "order_number", "status", "total", "customer_name", "created_at" }] }, "products": { "total": int, "items": [{ "id", "name", "slug", "image", "price", "category", "unit", "variants_count", "is_available", "orders": [{ "id", "order_number", "status", "created_at" }] }] } } }`. Later tasks add `riders`, `people`, `specials`, `stores` groups with the same `{ total, items }` shape.

- [ ] **Step 1: Write the failing tests**

Create `backend/tests/Feature/AdminSearchTest.php`:

```php
<?php

namespace Tests\Feature;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Store;
use App\Models\StoreStaff;
use App\Models\StoreProduct;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Admin palette search: one endpoint, role-scoped groups. Staff only ever
 * see their own store's orders/riders; the developer sees the chain.
 */
class AdminSearchTest extends TestCase
{
    use RefreshDatabase;

    private Store $storeA;

    private Store $storeB;

    private User $manager;

    private User $customer;

    protected function setUp(): void
    {
        parent::setUp();

        $this->storeA = $this->makeStore('Store A', 'store-a');
        $this->storeB = $this->makeStore('Store B', 'store-b');

        $this->manager = User::factory()->create(['role' => UserRole::StoreManager]);
        StoreStaff::create(['user_id' => $this->manager->id, 'store_id' => $this->storeA->id, 'role' => 'store_manager']);

        $this->customer = User::factory()->create([
            'role' => UserRole::Customer, 'name' => 'Nandi Mokoena', 'email' => 'nandi@example.com',
        ]);
    }

    private function makeStore(string $name, string $slug): Store
    {
        return Store::create([
            'name' => $name, 'slug' => $slug, 'address' => '1 Test Rd',
            'city' => 'Durban', 'province' => 'KZN', 'postal_code' => '4001',
            'phone' => '0310000000', 'latitude' => -29.85, 'longitude' => 31.02,
            'delivery_radius_km' => 10, 'is_active' => true,
        ]);
    }

    private function makeOrder(Store $store, string $number): Order
    {
        return Order::create([
            'order_number' => $number,
            'customer_id' => $this->customer->id,
            'store_id' => $store->id,
            'status' => OrderStatus::Delivered,
            'payment_status' => PaymentStatus::Paid,
            'subtotal' => 40.00, 'delivery_fee' => 10.00, 'total' => 50.00,
            'delivery_latitude' => -29.85, 'delivery_longitude' => 31.02,
        ]);
    }

    private function makeProduct(string $name, string $slug, array $extra = []): Product
    {
        $category = Category::firstOrCreate(['slug' => 'bakery'], ['name' => 'Bakery']);

        return Product::create(array_merge([
            'category_id' => $category->id, 'name' => $name, 'slug' => $slug,
            'unit' => 'each', 'price' => 19.99, 'is_active' => true,
        ], $extra));
    }

    public function test_manager_searches_only_their_store_orders(): void
    {
        $this->makeOrder($this->storeA, 'ORD-AAA-1001');
        $this->makeOrder($this->storeB, 'ORD-BBB-2002');

        $json = $this->actingAs($this->manager)
            ->getJson('/api/admin/search?q=ORD')
            ->assertOk()
            ->json('data');

        $this->assertSame(['ORD-AAA-1001'], collect($json['orders']['items'])->pluck('order_number')->all());
    }

    public function test_order_search_matches_customer_name(): void
    {
        $this->makeOrder($this->storeA, 'ORD-AAA-1001');

        $json = $this->actingAs($this->manager)
            ->getJson('/api/admin/search?q=nandi')
            ->assertOk()
            ->json('data');

        $this->assertSame(1, $json['orders']['total']);
        $this->assertSame('Nandi Mokoena', $json['orders']['items'][0]['customer_name']);
    }

    public function test_product_results_include_the_orders_it_appears_in(): void
    {
        $product = $this->makeProduct('Heritage Tee', 'heritage-tee');
        $order = $this->makeOrder($this->storeA, 'ORD-AAA-1001');
        OrderItem::create([
            'order_id' => $order->id, 'product_id' => $product->id,
            'product_name' => $product->name, 'quantity' => 1, 'unit_price' => 19.99, 'total_price' => 19.99,
        ]);

        $json = $this->actingAs($this->manager)
            ->getJson('/api/admin/search?q=heritage')
            ->assertOk()
            ->json('data');

        $this->assertSame('Heritage Tee', $json['products']['items'][0]['name']);
        $this->assertSame('ORD-AAA-1001', $json['products']['items'][0]['orders'][0]['order_number']);
    }

    public function test_product_search_matches_name_slug_and_description(): void
    {
        $this->makeProduct('Heritage Tee', 'heritage-tee');
        $this->makeProduct('Daily Chino', 'daily-chino', ['description' => 'The comfiest heritage cut.']);

        $json = $this->actingAs($this->manager)
            ->getJson('/api/admin/search?q=heritage')
            ->assertOk()
            ->json('data');

        $this->assertSame(2, $json['products']['total']);
    }

    public function test_wildcard_characters_are_matched_literally(): void
    {
        $this->makeProduct('100% Cotton Tee', 'cotton-tee');
        $this->makeProduct('Plain Tee', 'plain-tee');

        $percent = $this->actingAs($this->manager)
            ->getJson('/api/admin/search?q=' . urlencode('100%'))
            ->assertOk()
            ->json('data');
        $this->assertSame(1, $percent['products']['total']);

        $this->makeProduct('Navy_Tee', 'navy-tee');
        $this->makeProduct('NavyXTee', 'navy-x-tee');

        $underscore = $this->actingAs($this->manager)
            ->getJson('/api/admin/search?q=' . urlencode('y_t'))
            ->assertOk()
            ->json('data');
        $this->assertSame(['Navy_Tee'], collect($underscore['products']['items'])->pluck('name')->all());
    }

    public function test_query_shorter_than_two_characters_is_rejected(): void
    {
        $this->actingAs($this->manager)->getJson('/api/admin/search?q=a')->assertStatus(422);
    }

    public function test_developer_searches_all_stores(): void
    {
        $developer = User::factory()->create(['role' => UserRole::Developer]);
        $this->makeOrder($this->storeA, 'ORD-AAA-1001');
        $this->makeOrder($this->storeB, 'ORD-BBB-2002');

        $json = $this->actingAs($developer)
            ->getJson('/api/admin/search?q=ORD')
            ->assertOk()
            ->json('data');

        $this->assertSame(2, $json['orders']['total']);
    }
}
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `php artisan test --filter=AdminSearchTest`
Expected: FAIL - 404s, because the route does not exist yet.

- [ ] **Step 3: Implement the controller and route**

Create `backend/app/Http/Controllers/Api/Admin/SearchController.php`:

```php
<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\StoreProduct;
use App\Services\StoreContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * One round-trip search for the admin palette. Each group is role-scoped and
 * capped; the palette hides groups a role cannot open, so no result is a
 * dead end. Store staff only ever see their own store (StoreContext);
 * developers search chain-wide.
 */
final class SearchController extends Controller
{
    private const PER_GROUP = 5;

    private const EMPTY_GROUP = ['total' => 0, 'items' => []];

    public function __construct(private readonly StoreContext $storeContext) {}

    public function __invoke(Request $request): JsonResponse
    {
        $validated = $request->validate(['q' => ['required', 'string', 'min:2', 'max:100']]);
        $query = trim($validated['q']);
        $user = $request->user();
        $isDeveloper = $user->role === UserRole::Developer;
        // Never resolve a store for a developer: StoreContext aborts without
        // an explicit store_id and the palette is chain-wide in v1.
        $store = $isDeveloper ? null : $this->storeContext->resolve($user);
        $like = $this->likePattern($query);

        return response()->json(['data' => [
            'query' => $query,
            'orders' => $this->orders($like, $store),
            'products' => $this->products($like, $store),
        ]]);
    }

    /**
     * Escape LIKE metacharacters so user text matches literally. '|' is the
     * escape character because it needs no backslash quoting in either
     * SQLite or MySQL (ESCAPE '|').
     */
    private function likePattern(string $query): string
    {
        return '%' . str_replace(['|', '%', '_'], ['||', '|%', '|_'], $query) . '%';
    }

    private function orders(string $like, $store): array
    {
        $base = Order::query()
            ->when($store, fn ($q) => $q->where('store_id', $store->id))
            ->where(function ($q) use ($like) {
                $q->whereRaw("order_number LIKE ? ESCAPE '|'", [$like])
                    ->orWhereHas('customer', fn ($c) => $c
                        ->whereRaw("name LIKE ? ESCAPE '|'", [$like])
                        ->orWhereRaw("email LIKE ? ESCAPE '|'", [$like]));
            });

        $total = (clone $base)->count();
        $items = $base->with('customer:id,name')
            ->latest()
            ->limit(self::PER_GROUP)
            ->get()
            ->map(fn (Order $order) => [
                'id' => $order->id,
                'order_number' => $order->order_number,
                'status' => $order->status instanceof \BackedEnum ? $order->status->value : $order->status,
                'total' => (float) $order->total,
                'customer_name' => $order->customer?->name,
                'created_at' => $order->created_at?->toIso8601String(),
            ])->all();

        return ['total' => $total, 'items' => $items];
    }

    private function products(string $like, $store): array
    {
        $base = Product::query()->where(function ($q) use ($like) {
            $q->whereRaw("name LIKE ? ESCAPE '|'", [$like])
                ->orWhereRaw("slug LIKE ? ESCAPE '|'", [$like])
                ->orWhereRaw("description LIKE ? ESCAPE '|'", [$like]);
        });

        $total = (clone $base)->count();
        $products = $base->with('category:id,name')->withCount('variants')->orderBy('name')->limit(self::PER_GROUP)->get();
        $ids = $products->pluck('id')->all();

        // One query for availability and one for the orders each product is in.
        $availability = $store
            ? StoreProduct::query()->where('store_id', $store->id)->whereIn('product_id', $ids)
                ->pluck('is_available', 'product_id')
            : collect();

        $ordersByProduct = OrderItem::query()
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->whereIn('order_items.product_id', $ids)
            ->when($store, fn ($q) => $q->where('orders.store_id', $store->id))
            ->select('order_items.product_id', 'orders.id', 'orders.order_number', 'orders.status', 'orders.created_at')
            ->orderByDesc('orders.created_at')
            ->get()
            ->groupBy('product_id')
            ->map(fn ($rows) => $rows->take(self::PER_GROUP)->map(fn ($row) => [
                'id' => (int) $row->id,
                'order_number' => $row->order_number,
                'status' => $row->status instanceof \BackedEnum ? $row->status->value : $row->status,
                'created_at' => $row->created_at,
            ])->values()->all());

        $items = $products->map(fn (Product $product) => [
            'id' => $product->id,
            'name' => $product->name,
            'slug' => $product->slug,
            'image' => $product->image,
            'price' => (float) $product->price,
            'category' => $product->category?->name,
            'unit' => $product->unit,
            'variants_count' => $product->variants_count,
            'is_available' => $availability->has($product->id) ? (bool) $availability[$product->id] : null,
            'orders' => $ordersByProduct->get($product->id, []),
        ])->all();

        return ['total' => $total, 'items' => $items];
    }
}
```

Add the route inside the staff group in `backend/routes/api.php` (the `Route::prefix('admin')` group with the rider roster):

```php
Route::get('search', Admin\SearchController::class)->middleware('throttle:30,1');
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `php artisan test --filter=AdminSearchTest`
Expected: PASS (7 tests).

- [ ] **Step 5: Commit**

```bash
git add backend/app/Http/Controllers/Api/Admin/SearchController.php backend/routes/api.php backend/tests/Feature/AdminSearchTest.php
git commit -m "feat(admin): scoped search endpoint for orders and products"
```

---

## Task 2: Backend groups - riders, people, specials, stores and the role matrix

**Files:**
- Modify: `backend/app/Http/Controllers/Api/Admin/SearchController.php`
- Modify: `backend/app/Enums/UserRole.php` (only if a helper is missing - check first)
- Test: `backend/tests/Feature/AdminSearchTest.php`

**Interfaces:**
- Consumes: Task 1's `likePattern()`, `$store`, `$isDeveloper`; `App\Models\Rider` (`user(): BelongsTo`, `store(): BelongsTo`), `App\Models\User`, `App\Models\Special` (`store(): BelongsTo`), `App\Models\Store`.
- Produces: the full response also contains `riders`, `people`, `specials`, `stores` groups, each `{ total, items }`. Rider item: `{ id, name, email, store, is_suspended, is_approved }`; person item: `{ id, name, email, role }`; special item: `{ id, title, slug, is_active }`; store item: `{ id, name, slug }`. Groups the role may not open are `{ "total": 0, "items": [] }` (never omitted).

- [ ] **Step 1: Write the failing tests**

Append to `AdminSearchTest` (imports: `App\Models\Rider`):

```php
    private function makeRider(?Store $store): \App\Models\Rider
    {
        $user = User::factory()->create(['role' => UserRole::Rider, 'name' => 'Thabo Rider']);

        return \App\Models\Rider::create([
            'user_id' => $user->id, 'store_id' => $store?->id,
            'is_available' => true, 'max_radius_km' => 10, 'approved_at' => now(),
        ]);
    }

    public function test_manager_sees_riders_of_own_store_and_unassigned_only(): void
    {
        $own = $this->makeRider($this->storeA);
        $unassigned = $this->makeRider(null);
        $foreign = $this->makeRider($this->storeB);

        $json = $this->actingAs($this->manager)
            ->getJson('/api/admin/search?q=thabo')
            ->assertOk()
            ->json('data');

        $ids = collect($json['riders']['items'])->pluck('id');
        $this->assertTrue($ids->contains($own->id));
        $this->assertTrue($ids->contains($unassigned->id));
        $this->assertFalse($ids->contains($foreign->id));
    }

    public function test_manager_does_not_get_people_or_stores_groups(): void
    {
        $json = $this->actingAs($this->manager)
            ->getJson('/api/admin/search?q=store')
            ->assertOk()
            ->json('data');

        $this->assertSame(0, $json['people']['total']);
        $this->assertSame(0, $json['stores']['total']);
        $this->assertArrayHasKey('specials', $json);
    }

    public function test_logistics_officer_does_not_get_specials(): void
    {
        $officer = User::factory()->create(['role' => UserRole::LogisticsOfficer]);
        StoreStaff::create(['user_id' => $officer->id, 'store_id' => $this->storeA->id, 'role' => 'logistics_officer']);

        $json = $this->actingAs($officer)
            ->getJson('/api/admin/search?q=an')
            ->assertOk()
            ->json('data');

        $this->assertSame(0, $json['specials']['total']);
        $this->assertSame(0, $json['stores']['total']);
    }

    public function test_manager_sees_only_their_store_specials(): void
    {
        foreach ([[$this->storeA, 'Own Store Sale', 'own-store-sale'], [$this->storeB, 'Other Store Sale', 'other-store-sale']] as [$store, $title, $slug]) {
            \App\Models\Special::create([
                'title' => $title, 'slug' => $slug, 'store_id' => $store->id,
                'discount_type' => 'percentage', 'discount_value' => 10, 'starts_at' => now()->subDay(),
                'ends_at' => now()->addDay(), 'is_active' => true,
            ]);
        }

        $json = $this->actingAs($this->manager)
            ->getJson('/api/admin/search?q=sale')
            ->assertOk()
            ->json('data');

        $this->assertSame(['Own Store Sale'], collect($json['specials']['items'])->pluck('title')->all());
    }

    public function test_developer_gets_people_specials_and_stores(): void
    {
        $developer = User::factory()->create(['role' => UserRole::Developer]);
        \App\Models\Special::create([
            'title' => 'Winter Warmers', 'slug' => 'winter-warmers', 'store_id' => $this->storeA->id,
            'discount_type' => 'percentage', 'discount_value' => 10, 'starts_at' => now()->subDay(),
            'ends_at' => now()->addDay(), 'is_active' => true,
        ]);

        $json = $this->actingAs($developer)
            ->getJson('/api/admin/search?q=' . urlencode('win'))
            ->assertOk()
            ->json('data');

        $this->assertGreaterThanOrEqual(1, $json['specials']['total']);
        $this->assertGreaterThanOrEqual(1, $json['people']['total']); // the manager/customer users
        $this->assertGreaterThanOrEqual(1, $json['stores']['total']);
    }

    public function test_groups_are_capped_at_five_with_a_total(): void
    {
        foreach (range(1, 7) as $i) {
            $this->makeProduct("Cap Tee {$i}", "cap-tee-{$i}");
        }

        $json = $this->actingAs($this->manager)
            ->getJson('/api/admin/search?q=cap tee')
            ->assertOk()
            ->json('data');

        $this->assertCount(5, $json['products']['items']);
        $this->assertSame(7, $json['products']['total']);
    }
```

Notes for the implementer: `Special::create` field names must match the Special model's fillable/migration - check `backend/database/migrations/*specials*` and `App\Models\Special` and adjust the fixture if a column differs.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `php artisan test --filter=AdminSearchTest`
Expected: FAIL - undefined array keys `riders`, `people`, `specials`, `stores`.

- [ ] **Step 3: Implement the groups**

In `SearchController`:

```php
        $canSeeSpecials = in_array($user->role, [UserRole::Developer, UserRole::StoreOwner, UserRole::StoreManager], true);

        return response()->json(['data' => [
            'query' => $query,
            'orders' => $this->orders($like, $store),
            'products' => $this->products($like, $store),
            'riders' => $this->riders($like, $store, $isDeveloper),
            'people' => $isDeveloper ? $this->people($like) : self::EMPTY_GROUP,
            'specials' => $canSeeSpecials ? $this->specials($like, $store) : self::EMPTY_GROUP,
            'stores' => $isDeveloper ? $this->stores($like) : self::EMPTY_GROUP,
        ]]);
```

- `riders()`: `Rider::query()->with(['user:id,name,email', 'store:id,name'])`, `when(!$isDeveloper, fn ($q) => $q->where(fn ($x) => $x->where('store_id', $store->id)->orWhereNull('store_id')))`, matching `whereHas('user', ...)` on name/email with the same LIKE pattern. Item: `['id' => $rider->id, 'name' => $rider->user?->name, 'email' => $rider->user?->email, 'store' => $rider->store?->name, 'is_suspended' => $rider->suspended_at !== null, 'is_approved' => $rider->approved_at !== null]`.
- `people()`: `User::query()` excluding riders (`where('role', '!=', UserRole::Rider->value)`), matching name/email, `orderBy('name')`, limit 5, item `['id', 'name', 'email', 'role' => $user->role->value]`.
- `specials()`: `Special::query()->when($store, fn ($q) => $q->where('store_id', $store->id))->whereRaw("title LIKE ? ESCAPE '|'", [$like])`, item `['id', 'title', 'slug', 'is_active' => (bool) $special->is_active]`. Confirm the Special table's store column name from its migration.
- `stores()`: `Store::query()->whereRaw("name LIKE ? ESCAPE '|'", [$like])->orderBy('name')`, item `['id', 'name', 'slug']`.

Every group returns `['total' => (clone $base)->count(), 'items' => ...]` consistently.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `php artisan test --filter=AdminSearchTest`
Expected: PASS (12 tests).

- [ ] **Step 5: Commit**

```bash
git add backend/app/Http/Controllers/Api/Admin/SearchController.php backend/tests/Feature/AdminSearchTest.php
git commit -m "feat(admin): riders, people, specials and stores in search with role matrix"
```

---

## Task 3: Frontend data layer + palette shell

**Files:**
- Modify: `frontend/src/types/index.ts` (append the AdminSearch types)
- Modify: `frontend/src/lib/api.ts` (add `adminSearch`)
- Modify: `frontend/src/lib/query.ts` (add `useAdminSearch`)
- Create: `frontend/src/components/admin/AdminCommandPalette.tsx`
- Test: `frontend/src/components/admin/__tests__/AdminCommandPalette.test.tsx`

**Interfaces:**
- Produces:
  - Types `AdminSearchGroup<T>`, `AdminSearchOrder`, `AdminSearchProductOrder`, `AdminSearchProduct`, `AdminSearchRider`, `AdminSearchPerson`, `AdminSearchSpecial`, `AdminSearchStore`, `AdminSearchResults` in `@/types`.
  - `api.adminSearch(q: string): Promise<{ data: AdminSearchResults }>`.
  - `useAdminSearch(query: string)` TanStack Query hook, `enabled` only when `query.trim().length >= 2`, `queryKey: ['admin-search', query]`, `staleTime: 30_000`.
  - `AdminCommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void })` - the dialog only (no trigger); registers Ctrl/⌘+K itself.

- [ ] **Step 1: Write the failing test**

Create `frontend/src/components/admin/__tests__/AdminCommandPalette.test.tsx` following the mocking style of `frontend/src/app/(admin)/admin/riders/__tests__/RidersClient.test.tsx`:

```tsx
vi.mock('@/lib/query', () => ({ useAdminSearch: vi.fn() }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: pushMock }) }))

// results fixture with one order and one product
it('renders grouped results for the active tab', ...)
it('filters to one group when a tab is chosen', ...)
it('shows an error state with a retry button', ...)
it('does not query for a single character', ...)
it('debounces typing and never shows an older query under a newer one', ...) // fake timers: type 'na' then 'navy'; the mock returns distinct data per query; after 250ms assert the rendered rows are the 'navy' ones
it('opens on Ctrl+K', ...) // fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
```

Assertions: order row shows `ORD-AAA-1001`; product row shows `Heritage Tee`; tabs `All / Orders / Products / Riders / People` render (People only when the payload has it - v1: render tabs only for groups present with `total > 0` OR always the five main tabs; pick: always render All/Orders/Products/Riders/People, hide People when `people.total === 0` and the role can't see it - simplest is to render tabs for groups with a `total > 0` plus All).

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/components/admin/__tests__/AdminCommandPalette.test.tsx`
Expected: FAIL - module `AdminCommandPalette` not found.

- [ ] **Step 3: Implement the types, api method, hook and palette shell**

`types/index.ts`:

```ts
export interface AdminSearchGroup<T> { total: number; items: T[] }
export interface AdminSearchOrder { id: number; order_number: string; status: string; total: number; customer_name: string | null; created_at: string }
export interface AdminSearchProductOrder { id: number; order_number: string; status: string; created_at: string }
export interface AdminSearchProduct { id: number; name: string; slug: string; image: string | null; price: number; category: string | null; unit: string | null; variants_count: number; is_available: boolean | null; orders: AdminSearchProductOrder[] }
export interface AdminSearchRider { id: number; name: string | null; email: string | null; store: string | null; is_suspended: boolean; is_approved: boolean }
export interface AdminSearchPerson { id: number; name: string; email: string; role: string }
export interface AdminSearchSpecial { id: number; title: string; slug: string; is_active: boolean }
export interface AdminSearchStore { id: number; name: string; slug: string }
export interface AdminSearchResults {
  query: string
  orders: AdminSearchGroup<AdminSearchOrder>
  products: AdminSearchGroup<AdminSearchProduct>
  riders: AdminSearchGroup<AdminSearchRider>
  people: AdminSearchGroup<AdminSearchPerson>
  specials: AdminSearchGroup<AdminSearchSpecial>
  stores: AdminSearchGroup<AdminSearchStore>
}
```

`api.ts` (near the other admin methods): `adminSearch: (q: string) => request<{ data: AdminSearchResults }>(`/admin/search?q=${encodeURIComponent(q)}`),`

`query.ts`:

```ts
export function useAdminSearch(query: string) {
  return useQuery({
    queryKey: ['admin-search', query],
    queryFn: () => api.adminSearch(query).then(r => r.data),
    enabled: query.trim().length >= 2,
    staleTime: 30_000,
  })
}
```

`AdminCommandPalette.tsx`: `'use client'`; uses the existing `Modal` primitive (`Modal / ModalContent`) from `@/components/ui/modal`; input autofocus; `useEffect` keydown listener for `(e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k'` calling `onOpenChange(true)` and `e.preventDefault()`; debounce the input value (200ms) into `useAdminSearch`; tabs `all | orders | products | riders | people`; group rendering with a colour accent per entity (orders `text-primary`, products `text-accent`, riders `text-emerald-600`, people `text-violet-600`, specials `text-amber-600`, stores `text-slate-500`); loading skeleton rows, error state with "Try again", empty state `No results for "…"`, and a hint state below two characters.

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/components/admin/__tests__/AdminCommandPalette.test.tsx`
Expected: PASS.

- [ ] **Step 5: Typecheck and commit**

Run: `npx tsc --noEmit` → clean.

```bash
git add frontend/src/types/index.ts frontend/src/lib/api.ts frontend/src/lib/query.ts frontend/src/components/admin/AdminCommandPalette.tsx frontend/src/components/admin/__tests__/AdminCommandPalette.test.tsx
git commit -m "feat(admin): search palette shell with debounced grouped results"
```

---

## Task 4: Palette actions - keyboard, navigation, product expand and quick view

**Files:**
- Modify: `frontend/src/components/admin/AdminCommandPalette.tsx`
- Create: `frontend/src/components/admin/ProductQuickView.tsx`
- Test: `frontend/src/components/admin/__tests__/AdminCommandPalette.test.tsx`

**Interfaces:**
- Consumes: Task 3's `useAdminSearch`, `AdminSearchResults`, `AdminSearchProduct`, the `Modal` primitive, `SafeImage`, `formatZar` from `@/lib/money`.
- Produces: `ProductQuickView({ product, open, onOpenChange }: { product: AdminSearchProduct | null; open: boolean; onOpenChange: (open: boolean) => void })`.

- [ ] **Step 1: Write the failing tests**

Add to the palette test file:

```tsx
it('moves the active row with arrow keys and opens orders on Enter', ...) // expect(pushMock).toHaveBeenCalledWith('/admin/orders')
it('navigates to riders for a rider result', ...)                        // pushMock '/admin/riders'
it('expands a product to list its orders', ...)                           // click chevron -> 'ORD-AAA-1001' visible
it('shows "No orders yet" for a product with no orders', ...)             // review focus #4
it('opens the product quick view without navigating', ...)                // click product -> dialog with name; pushMock not called
it('restores body scroll after closing the product modal and palette', ...) // review focus #5: open product modal, press Escape twice, expect document.body.style.overflow === ''
```

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run src/components/admin/__tests__/AdminCommandPalette.test.tsx`
Expected: FAIL on the new assertions.

- [ ] **Step 3: Implement interactions and the quick view**

Palette: flatten visible groups for the active tab into `rows` (`order | product | rider | person | special | store`), `activeIndex` state reset when tab/query changes; `onKeyDown` on the input handles ArrowDown/ArrowUp (clamp/wrap), Enter (`activate(row)`), and the dialog's native cancel handles Escape. `activate`:
- order → `router.push('/admin/orders')` and `onOpenChange(false)`
- rider → `/admin/riders`; person → `/admin/users`; special → `/admin/specials`; store → `/admin/stores` (same close behaviour)
- product → `setSelectedProduct(product)` (palette stays open under the modal)

Product row: chevron button toggles `expandedProductId`; expanded panel lists `product.orders` (each a button → `/admin/orders`) or `No orders yet` when empty.

`ProductQuickView`: `Modal` + `ModalContent`; `SafeImage src={product.image}`; name, category, unit, `formatZar(product.price)`, `{product.variants_count} variant(s)`; availability pill: `is_available === true` → "In stock", `false` → "Out of stock", `null` → "Availability varies by store"; orders count; a `Link href="/admin/products"` labelled "Open in Products admin" rendered only when the auth user's role is developer (`useAuthStore`).

Accessibility in the palette list: the input keeps focus and carries `aria-activedescendant={rowDomId(rows[activeIndex])}` while the active row has that id and `aria-selected="true"`.

- [ ] **Step 4: Run to verify they pass**

Run: `npx vitest run src/components/admin/__tests__/AdminCommandPalette.test.tsx` → PASS.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/components/admin/AdminCommandPalette.tsx frontend/src/components/admin/ProductQuickView.tsx frontend/src/components/admin/__tests__/AdminCommandPalette.test.tsx
git commit -m "feat(admin): keyboard-first palette actions with product quick view"
```

---

## Task 5: Mount the palette in AdminNav

**Files:**
- Modify: `frontend/src/components/admin/AdminNav.tsx`
- Test: `frontend/src/components/admin/__tests__/AdminNav.test.tsx` (new)

**Interfaces:**
- Consumes: Task 3/4's `AdminCommandPalette({ open, onOpenChange })`.
- Produces: `NavLinks` gains an `onSearch?: () => void` prop; a Search trigger renders after the Dashboard link in both the desktop sidebar and the mobile drawer header.

- [ ] **Step 1: Write the failing test**

```tsx
vi.mock('next/navigation', () => ({ usePathname: () => '/admin/dashboard', useRouter: () => ({ push: vi.fn() }) }))
vi.mock('@/stores/auth-store', () => ({ useAuthStore: () => ({ user: { id: 1, name: 'M', role: 'store_manager' } }) }))

it('renders a search trigger and opens the palette on click', ...) // click 'Search' button -> dialog role appears
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run src/components/admin/__tests__/AdminNav.test.tsx`
Expected: FAIL - no Search button.

- [ ] **Step 3: Mount it**

In `AdminNav`: `const [searchOpen, setSearchOpen] = useState(false)`; pass `onSearch={() => setSearchOpen(true)}` to both `NavLinks` instances; render `<AdminCommandPalette open={searchOpen} onOpenChange={setSearchOpen} />` once at the end of the root fragment (inside the client component, outside the drawer so it survives the drawer closing). The trigger is a button styled like a nav row: `Search` label, `⌘K` / `Ctrl K` hint (hide the hint under `sm`), `Search` icon.

- [ ] **Step 4: Run to verify it passes**

Run: `npx vitest run src/components/admin/__tests__/AdminNav.test.tsx` → PASS.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/components/admin/AdminNav.tsx frontend/src/components/admin/__tests__/AdminNav.test.tsx
git commit -m "feat(admin): search palette in the admin navigation"
```

---

## Task 6: Inventory In stock / Out of stock toggle with confirmation

**Files:**
- Modify: `frontend/src/app/(admin)/admin/inventory/InventoryClient.tsx`
- Test: `frontend/src/app/(admin)/admin/inventory/__tests__/InventoryClient.test.tsx` (new)

**Interfaces:**
- Consumes: `api.getStoreInventory(storeId?: number)` and `api.updateStoreInventory(productId: number, data: { stock_quantity?: number; is_available?: boolean }, storeId?: number)` (existing), the `Modal` primitive, `sonner`'s `toast`.
- Produces: nothing new for others; the row action becomes the primary In/Out control.

- [ ] **Step 1: Write the failing test**

Wrap the component in a `QueryClientProvider` (retry: false) as the cart checkout tests do; mock `@/lib/api` (`getStoreInventory` resolves two rows: one `is_available: true`, one `false`, one with `reserved_quantity: 3`), `@/lib/query` (`useStores: () => ({ data: [] })`), `@/stores/auth-store` (manager), and `sonner`.

```tsx
it('shows In stock and Out of stock states from is_available', ...)
it('asks for confirmation before marking a product out of stock', ...) // click -> dialog with product name; Cancel -> api not called
it('calls updateStoreInventory with is_available false on confirm', ...)
it('calls updateStoreInventory with is_available true for an unavailable product', ...)
it('keeps the toggle for products with reserved stock and surfaces API errors', ...) // review focus #6: mutation rejects -> toast.error
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run "src/app/(admin)/admin/inventory/__tests__/InventoryClient.test.tsx"`
Expected: FAIL - no In/Out button.

- [ ] **Step 3: Implement the toggle + confirm modal**

In `InventoryClient`: `const [availabilityTarget, setAvailabilityTarget] = useState<InventoryItem | null>(null)`. In each row's action area (before the numeric editor) render:

```tsx
<button
  onClick={() => setAvailabilityTarget(item)}
  className={item.is_available ? 'inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100' : 'inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-100'}
>
  {item.is_available ? <Check size={12} /> : <X size={12} />}
  {item.is_available ? 'In stock' : 'Out of stock'}
</button>
```

A `Modal` confirm dialog: title `Mark "${product?.name}" out of stock?` (or in stock), body "Customers won't be able to buy it at this store until it's back in stock." (out) / "Customers will be able to buy it again at this store." (in), Cancel + Confirm. Confirm calls `updateMutation.mutate({ productId: item.product_id, data: { is_available: !item.is_available } })` and closes on success. Keep the existing numeric stock editor untouched.

- [ ] **Step 4: Run to verify it passes**

Run: `npx vitest run "src/app/(admin)/admin/inventory/__tests__/InventoryClient.test.tsx"` → PASS.

- [ ] **Step 5: Full verification and commit**

Run: `npx vitest run` (frontend) and `php artisan test --filter=AdminSearchTest` → all green; `npx tsc --noEmit` → clean.

```bash
git add frontend/src/app/(admin)/admin/inventory/InventoryClient.tsx frontend/src/app/(admin)/admin/inventory/__tests__/InventoryClient.test.tsx
git commit -m "feat(admin): In stock/Out of stock toggle with confirmation"
```