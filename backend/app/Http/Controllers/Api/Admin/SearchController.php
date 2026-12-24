<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Rider;
use App\Models\Special;
use App\Models\Store;
use App\Models\StoreProduct;
use App\Models\User;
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
        // Effective roles, not the account role: hiring writes store_staff only.
        $canSeeSpecials = $user->hasAnyRole('developer', 'store_owner', 'store_manager');

        return response()->json(['data' => [
            'query' => $query,
            'orders' => $this->orders($like, $store),
            'products' => $this->products($like, $store),
            'riders' => $this->riders($like, $store, $isDeveloper),
            'people' => $isDeveloper ? $this->people($like) : self::EMPTY_GROUP,
            'specials' => $canSeeSpecials ? $this->specials($like, $store) : self::EMPTY_GROUP,
            'stores' => $isDeveloper ? $this->stores($like) : self::EMPTY_GROUP,
        ]]);
    }

    /**
     * Escape LIKE metacharacters so user text matches literally. '|' is the
     * escape character because it needs no backslash quoting in either
     * SQLite or MySQL (ESCAPE '|').
     */
    private function likePattern(string $query): string
    {
        return '%'.str_replace(['|', '%', '_'], ['||', '|%', '|_'], $query).'%';
    }

    private function orders(string $like, ?Store $store): array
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

    private function products(string $like, ?Store $store): array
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

    private function riders(string $like, ?Store $store, bool $isDeveloper): array
    {
        $base = Rider::query()
            ->when(! $isDeveloper, fn ($q) => $q->where(fn ($x) => $x
                ->where('store_id', $store->id)
                ->orWhereNull('store_id')))
            ->whereHas('user', fn ($u) => $u
                ->whereRaw("name LIKE ? ESCAPE '|'", [$like])
                ->orWhereRaw("email LIKE ? ESCAPE '|'", [$like]));

        $total = (clone $base)->count();
        $items = $base->with(['user:id,name,email', 'store:id,name'])
            ->limit(self::PER_GROUP)
            ->get()
            ->map(fn (Rider $rider) => [
                'id' => $rider->id,
                'name' => $rider->user?->name,
                'email' => $rider->user?->email,
                'store' => $rider->store?->name,
                'is_suspended' => $rider->suspended_at !== null,
                'is_approved' => $rider->approved_at !== null,
            ])->all();

        return ['total' => $total, 'items' => $items];
    }

    private function people(string $like): array
    {
        $base = User::query()
            ->where('role', '!=', UserRole::Rider->value)
            ->where(fn ($q) => $q
                ->whereRaw("name LIKE ? ESCAPE '|'", [$like])
                ->orWhereRaw("email LIKE ? ESCAPE '|'", [$like]));

        $total = (clone $base)->count();
        $items = $base->orderBy('name')
            ->limit(self::PER_GROUP)
            ->get()
            ->map(fn (User $person) => [
                'id' => $person->id,
                'name' => $person->name,
                'email' => $person->email,
                'role' => $person->role->value,
            ])->all();

        return ['total' => $total, 'items' => $items];
    }

    private function specials(string $like, ?Store $store): array
    {
        $base = Special::query()
            ->when($store, fn ($q) => $q->where('store_id', $store->id))
            ->whereRaw("title LIKE ? ESCAPE '|'", [$like]);

        $total = (clone $base)->count();
        $items = $base->orderByDesc('start_date')
            ->limit(self::PER_GROUP)
            ->get()
            ->map(fn (Special $special) => [
                'id' => $special->id,
                'title' => $special->title,
                'slug' => $special->slug,
                'is_active' => (bool) $special->is_active,
            ])->all();

        return ['total' => $total, 'items' => $items];
    }

    private function stores(string $like): array
    {
        $base = Store::query()->whereRaw("name LIKE ? ESCAPE '|'", [$like]);

        $total = (clone $base)->count();
        $items = $base->orderBy('name')
            ->limit(self::PER_GROUP)
            ->get()
            ->map(fn (Store $store) => [
                'id' => $store->id,
                'name' => $store->name,
                'slug' => $store->slug,
            ])->all();

        return ['total' => $total, 'items' => $items];
    }
}
