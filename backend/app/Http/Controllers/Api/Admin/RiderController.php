<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\OrderStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Review;
use App\Models\Rider;
use App\Services\AuditService;
use App\Services\StoreContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Rider roster management. Developers see the whole chain; store staff see
 * their own store's riders plus unassigned applicants, and may only act on
 * those.
 */
class RiderController extends Controller
{
    public function __construct(
        private StoreContext $storeContext,
        private AuditService $audit,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $perPage = $request->has('per_page') ? max(1, min((int) $request->query('per_page'), 100)) : 50;

        $query = Rider::with(['user:id,name,email,phone,is_active', 'store:id,name,slug']);

        if ($user->role === UserRole::Developer) {
            if ($request->query('store_id') !== null) {
                $query->where('store_id', (int) $request->query('store_id'));
            }
        } else {
            $store = $this->storeContext->resolve($user);
            $query->where(function ($q) use ($store) {
                $q->where('store_id', $store->id)->orWhereNull('store_id');
            });
        }

        match ((string) $request->query('status', '')) {
            'pending' => $query->whereNull('approved_at'),
            'approved' => $query->whereNotNull('approved_at')->whereNull('suspended_at'),
            'suspended' => $query->whereNotNull('suspended_at'),
            default => null,
        };

        if (($search = trim((string) $request->query('q', ''))) !== '') {
            $query->where(function ($q) use ($search) {
                $q->whereHas('user', function ($uq) use ($search) {
                    $uq->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%");
                });
            });
        }

        $paginator = $query->orderByDesc('id')->paginate($perPage);

        return response()->json([
            'data' => collect($paginator->items())->map(fn (Rider $rider) => $this->present($rider))->values(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $rider = Rider::with(['user:id,name,email,phone,is_active', 'store:id,name,slug'])->findOrFail($id);
        // Unassigned applicants are listed for assignment, so their detail
        // must be readable too (it is read-only: actions stay store-scoped).
        $this->authorizeRider($request, $rider, allowUnassigned: true);

        $activeDeliveries = Order::where('rider_id', $rider->id)
            ->whereIn('status', [
                OrderStatus::Confirmed->value,
                OrderStatus::Preparing->value,
                OrderStatus::OutForDelivery->value,
            ])
            ->with('items', 'store')
            ->orderByDesc('created_at')
            ->get();

        $history = Order::where('rider_id', $rider->id)
            ->where('status', OrderStatus::Delivered)
            ->with('items', 'store')
            ->orderByDesc('created_at')
            ->paginate(20, ['*'], 'history_page');

        $lastLocation = $rider->locations()->orderByDesc('recorded_at')->first();

        // Customer reviews and comments left for this rider, newest first.
        // Logistics officers supervise service quality, so this is part of
        // the roster detail, not an admin-only extra.
        $reviews = Review::with('reviewer:id,name')
            ->where('rider_id', $rider->id)
            ->orderByDesc('created_at')
            ->get(['id', 'order_id', 'reviewer_id', 'rating', 'comment', 'created_at']);

        return response()->json([
            'data' => array_merge($this->present($rider), [
                'reviews' => $reviews,
                'active_deliveries' => $activeDeliveries,
                'history' => $history,
                'last_location' => $lastLocation ? [
                    'latitude' => $lastLocation->latitude,
                    'longitude' => $lastLocation->longitude,
                    'accuracy' => $lastLocation->accuracy,
                    'recorded_at' => $lastLocation->recorded_at,
                    'order_id' => $lastLocation->order_id,
                ] : null,
            ]),
        ]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $rider = Rider::findOrFail($id);
        $this->authorizeRider($request, $rider, allowUnassigned: true);

        $validated = $request->validate([
            'store_id' => 'nullable|exists:stores,id',
            'vehicle_type' => 'nullable|string|in:motorcycle,vehicle',
            'license_plate' => 'nullable|string|max:20',
            'max_radius_km' => 'numeric|min:0',
        ]);

        if (array_key_exists('store_id', $validated) && $request->user()->role !== UserRole::Developer) {
            $store = $this->storeContext->resolve($request->user());
            abort_unless((int) $validated['store_id'] === $store->id, 403, 'You can only assign riders to your own store');
        }

        $previousStoreId = $rider->store_id;
        $rider->update($validated);

        if (array_key_exists('store_id', $validated)
            && $validated['store_id'] !== null
            && (int) $validated['store_id'] !== (int) $previousStoreId) {
            $this->audit->logRiderStoreAssigned($request->user(), $rider->id, (int) $validated['store_id']);
        }

        return response()->json(['data' => $this->present($rider->fresh(['user:id,name,email,phone,is_active', 'store:id,name,slug']))]);
    }

    public function approve(Request $request, int $id): JsonResponse
    {
        $rider = Rider::findOrFail($id);
        $this->authorizeRider($request, $rider, allowUnassigned: true);

        if ($rider->store_id === null && $request->user()->role !== UserRole::Developer) {
            // Approving an unassigned applicant brings them onto this store's roster.
            $rider->store_id = $this->storeContext->resolve($request->user())->id;
        }

        if ($rider->approved_at === null) {
            $rider->approved_at = now();
            $rider->save();
            $this->audit->logRiderApproved($request->user(), $rider->id);
        } else {
            $rider->save();
        }

        return response()->json(['data' => $this->present($rider->fresh(['user:id,name,email,phone,is_active', 'store:id,name,slug']))]);
    }

    public function suspend(Request $request, int $id): JsonResponse
    {
        $rider = Rider::findOrFail($id);
        $this->authorizeRider($request, $rider);

        if ($rider->suspended_at === null) {
            $rider->suspended_at = now();
            $rider->save();
            $this->audit->logRiderSuspended($request->user(), $rider->id);
        }

        return response()->json(['data' => $this->present($rider->fresh(['user:id,name,email,phone,is_active', 'store:id,name,slug']))]);
    }

    public function unsuspend(Request $request, int $id): JsonResponse
    {
        $rider = Rider::findOrFail($id);
        $this->authorizeRider($request, $rider);

        $wasSuspended = $rider->suspended_at !== null;
        $rider->suspended_at = null;
        $rider->save();

        if ($wasSuspended) {
            $this->audit->logRiderUnsuspended($request->user(), $rider->id);
        }

        return response()->json(['data' => $this->present($rider->fresh(['user:id,name,email,phone,is_active', 'store:id,name,slug']))]);
    }

    private function authorizeRider(Request $request, Rider $rider, bool $allowUnassigned = false): void
    {
        $user = $request->user();
        if ($user->role === UserRole::Developer) {
            return;
        }

        $store = $this->storeContext->resolve($user);
        $allowed = $rider->store_id === $store->id
            || ($allowUnassigned && $rider->store_id === null);

        abort_unless($allowed, 403, 'Rider does not belong to your store');
    }

    /**
     * Roster view of a rider: identity, fleet state and performance. Payroll
     * data (banking details) is deliberately never exposed here.
     */
    private function present(Rider $rider): array
    {
        return [
            'id' => $rider->id,
            'user_id' => $rider->user_id,
            'store_id' => $rider->store_id,
            'vehicle_type' => $rider->vehicle_type,
            'license_plate' => $rider->license_plate,
            'is_available' => $rider->is_available,
            'max_radius_km' => $rider->max_radius_km,
            'xp' => $rider->xp,
            'level' => $rider->level,
            'total_deliveries' => $rider->total_deliveries,
            'average_rating' => $rider->average_rating,
            'approved_at' => $rider->approved_at,
            'suspended_at' => $rider->suspended_at,
            'is_approved' => $rider->approved_at !== null,
            'is_suspended' => $rider->suspended_at !== null,
            'user' => $rider->user,
            'store' => $rider->store,
            'created_at' => $rider->created_at,
        ];
    }
}
