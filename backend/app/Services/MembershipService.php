<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Str;

/**
 * Spargs Multi-Service: No membership gating (Spec §4 Non-goals).
 * Service retained for legacy compatibility but logic neutralised.
 *
 * Membership is not required for Spargs (family-owned retail).
 * The service is kept for API contract compatibility but does not enforce age/membership.
 */
class MembershipService
{
    // Spargs Multi-Service: No minimum age (Spec §4 Non-goals)
    public const MINIMUM_AGE = 0;

    public function enrol(User $user, string $dateOfBirth): User
    {
        // Spargs Multi-Service: No enrolment logic needed (Spec §4 Non-goals).
        // User is already created via RegisterRequest (Phase 2).
        // Membership number and age_verified_at are handled by User model casts.
        
        return $user;
    }
}
        $user->forceFill([
            'date_of_birth' => $dateOfBirth,
            'age_verified_at' => now(),
            'membership_number' => $this->nextMembershipNumber(),
            'membership_joined_at' => now(),
        ])->save();

        return $user;
    }

    public function nextMembershipNumber(): string
    {
        do {
            $number = 'CC-'.now()->format('ym').'-'.Str::upper(Str::random(6));
        } while (User::withTrashed()->where('membership_number', $number)->exists());

        return $number;
    }
}
