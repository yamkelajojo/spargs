<?php

namespace App\Http\Controllers\Api;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;
use Symfony\Component\HttpFoundation\Response;

/**
 * Google sign-up / sign-in.
 *
 * Scaffolded ahead of deployment: once GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET
 * are set and laravel/socialite is installed, these endpoints work without
 * further code changes. Until then they answer 501 with a clear message
 * instead of pretending to be wired up.
 */
class GoogleAuthController extends Controller
{
    public function redirect(): Response
    {
        $unavailable = $this->unavailable();
        if ($unavailable !== null) {
            return $unavailable;
        }

        return Socialite::driver('google')->stateless()->redirect();
    }

    public function callback(Request $request): Response
    {
        $unavailable = $this->unavailable();
        if ($unavailable !== null) {
            return $unavailable;
        }

        try {
            $googleUser = Socialite::driver('google')->stateless()->user();
        } catch (\Throwable $e) {
            report($e);

            return response()->json(['message' => 'Google sign-in failed. Please try again.'], 422);
        }

        $email = $googleUser->getEmail();
        if (! is_string($email) || $email === '') {
            return response()->json(['message' => 'Google did not return an email address.'], 422);
        }

        $user = User::firstOrCreate(
            ['email' => $email],
            [
                // Google accounts are already verified, and the name is only
                // ever set here (names are permanent after registration).
                'name' => trim((string) $googleUser->getName()) ?: User::nameFromEmail($email),
                'password' => Hash::make(Str::random(40)),
                'role' => UserRole::Customer,
                'is_active' => true,
                'email_verified_at' => now(),
            ]
        );

        if (! $user->is_active) {
            return response()->json(['message' => 'Account suspended.'], 403);
        }

        if ($request->hasSession()) {
            Auth::guard('web')->login($user);
            $request->session()->regenerate();
        }

        // Same payload as the password login so the SPA can share one handler.
        return response()->json([
            'user' => $user->load(['rider', 'store', 'storeStaff.store']),
            'token' => $user->createToken('mobile')->plainTextToken,
        ]);
    }

    private function unavailable(): ?JsonResponse
    {
        $configured = filled(config('services.google.client_id'))
            && filled(config('services.google.client_secret'));
        $socialiteInstalled = class_exists(Socialite::class);

        if ($configured && $socialiteInstalled) {
            return null;
        }

        return response()->json([
            'message' => 'Google sign-in is coming soon.',
            'reason' => 'google_not_configured',
        ], 501);
    }
}
