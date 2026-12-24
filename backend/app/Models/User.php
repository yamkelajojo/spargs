<?php

namespace App\Models;

use App\Enums\StaffRole;
use App\Enums\UserRole;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable implements MustVerifyEmail
{
    use HasApiTokens, HasFactory, Notifiable, SoftDeletes;

    protected $guarded = ['id'];

    protected $hidden = [
        'password',
        'remember_token',
        // A push token is a credential for sending notifications to the
        // device; it has no business in API payloads about other users.
        'push_token',
    ];

    /**
     * Membership state is derived, not stored twice. `is_member` lets the SPA
     * and the mobile app render the member badge without re-implementing the
     * rule (number present + age verified).
     */
    protected $appends = ['is_member'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'role' => UserRole::class,
            'is_active' => 'boolean',
            'date_of_birth' => 'date',
            'age_verified_at' => 'datetime',
            'membership_joined_at' => 'datetime',
        ];
    }

    /** A member is an adult whose membership has been activated. */
    public function isMember(): bool
    {
        return $this->membership_number !== null && $this->age_verified_at !== null;
    }

    protected function getIsMemberAttribute(): bool
    {
        return $this->isMember();
    }

    /** Age in whole years, or null when no date of birth is on file. */
    public function age(): ?int
    {
        return $this->date_of_birth?->age;
    }

    /**
     * Every role this account can act as: the primary account role plus any
     * store-staff assignment. Hiring writes only `store_staff`, so
     * authorization must consult both or a freshly hired manager stays
     * locked out of the manager routes.
     *
     * @return array<int, UserRole>
     */
    public function effectiveRoles(): array
    {
        $roles = [$this->role];

        $staffRoles = $this->relationLoaded('storeStaff')
            ? $this->storeStaff->pluck('role')
            : $this->storeStaff()->pluck('role');

        foreach ($staffRoles as $staffRole) {
            $value = $staffRole instanceof StaffRole ? $staffRole->value : (string) $staffRole;
            $role = UserRole::tryFrom($value);

            if ($role !== null && ! in_array($role, $roles, true)) {
                $roles[] = $role;
            }
        }

        return $roles;
    }

    /** Authorization check across the account role and store assignments. */
    public function hasAnyRole(string ...$roles): bool
    {
        foreach ($this->effectiveRoles() as $role) {
            if (in_array($role->value, $roles, true)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Fallback display name when registration carries no usable name:
     * the email local part, split on separators, title-cased.
     * "john.doe2@example.com" → "John Doe".
     */
    public static function nameFromEmail(string $email): string
    {
        $local = strstr($email, '@', true) ?: $email;
        $words = preg_split('/[._\-+\d]+/', $local, -1, PREG_SPLIT_NO_EMPTY) ?: [];

        return $words === [] ? 'Spargs Customer' : \Illuminate\Support\Str::title(implode(' ', $words));
    }

    public function store(): HasOne
    {
        return $this->hasOne(Store::class, 'owner_id');
    }

    public function storeStaff(): HasMany
    {
        return $this->hasMany(StoreStaff::class);
    }

    public function rider(): HasOne
    {
        return $this->hasOne(Rider::class);
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class, 'customer_id');
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class, 'reviewer_id');
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class);
    }

    public function activityLogs(): HasMany
    {
        return $this->hasMany(OrderActivityLog::class);
    }

    public function cartItems(): HasMany
    {
        return $this->hasMany(CartItem::class);
    }

    public function addresses(): HasMany
    {
        return $this->hasMany(UserAddress::class);
    }
}
