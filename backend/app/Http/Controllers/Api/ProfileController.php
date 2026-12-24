<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProfileController extends Controller
{
    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'nullable|string|max:255',
            'email' => 'nullable|string|email|max:255|unique:users,email,'.$request->user()->id,
            'phone' => 'nullable|string|max:20',
            'avatar' => 'nullable|string|max:255',
        ]);

        $user = $request->user();

        // A customer's identity is fixed at registration: the name (possibly
        // derived from the email), email and phone are not self-service.
        if ($user->role === \App\Enums\UserRole::Customer) {
            $lockedChange = collect(['name', 'email', 'phone'])->first(
                fn (string $field) => array_key_exists($field, $validated)
                    && (string) $validated[$field] !== (string) $user->{$field}
            );
            if ($lockedChange !== null) {
                return response()->json([
                    'message' => 'Profile details cannot be changed after registration.',
                    'reason' => 'profile_locked',
                ], 422);
            }
        }

        // Only exclude keys that were never sent (absent from request).
        // Explicit nulls should clear the field.
        $filtered = $validated;
        $emailChanged = isset($filtered['email']) && $filtered['email'] !== $user->email;
        if ($emailChanged) {
            $filtered['email_verified_at'] = null;
        }
        $user->update($filtered);

        // The new address must actually receive a verification link —
        // otherwise the customer is silently stranded unverified.
        if ($emailChanged) {
            $user->sendEmailVerificationNotification();
        }

        // Same shape as /auth/user: the SPA stores this response as the
        // session user, so dropping the store relations here would make the
        // dashboard forget which store the account belongs to.
        return response()->json($user->fresh()->load(['rider', 'store', 'storeStaff.store']));
    }
}
