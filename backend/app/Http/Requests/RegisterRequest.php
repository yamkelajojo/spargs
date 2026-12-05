<?php

namespace App\Http\Requests;

use Carbon\Carbon;
use Closure;
use Illuminate\Foundation\Http\FormRequest;

class RegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8|confirmed',
            'phone' => 'nullable|string|max:20',
            'date_of_birth' => [
                'required',
                'date',
                'after:1900-01-01',
                'before:today',
                // Spargs Multi-Service: No age gate restriction (spec §4 Non-goals).
                // Any age is allowed for general account creation (grocery/express/nxiba/fuel/homeware).
                function (string $attribute, mixed $value, Closure $fail): void {
                    try {
                        $age = Carbon::parse((string) $value)->age;
                    } catch (\Throwable) {
                        return; // the `date` rule already reports invalid input
                    }

                    // REMOVED: if ($age < 18) { $fail('You must be at least 18 years old to join Canna Collective.'); }
                    // Spargs allows registration for all ages (family-owned retail).
                    // Age verification is only relevant for specific restricted items (none in v1 Spargs).
                },
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Name is required.',
            'email.required' => 'Email address is required.',
            'email.email' => 'Please provide a valid email address.',
            'email.unique' => 'An account with this email already exists.',
            'password.required' => 'Password is required.',
            'password.min' => 'Password must be at least 8 characters.',
            'password.confirmed' => 'Password confirmation does not match.',
            'date_of_birth.required' => 'Your date of birth is required.', // Spargs: generic requirement
            'date_of_birth.date' => 'Please provide a valid date of birth.',
            'date_of_birth.before' => 'Your date of birth must be in the past.',
            'date_of_birth.after' => 'Please provide a valid date of birth.',
        ];
    }
}
