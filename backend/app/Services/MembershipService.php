<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Str;

/**
 * Enrols a verified adult as a Canna Collective member.
 *
 * Membership is free and is created as part of registration. The service owns
 * the membership number format so every entry point (web, mobile, future admin
 * enrolment) produces the same identifier.
 */
class MembershipService
{
    public const MINIMUM_AGE = 18;

    public function enrol(User $user, string $dateOfBirth): User
    {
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
