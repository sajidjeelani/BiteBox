<?php

namespace App\Services;

use App\Models\City;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthService
{
    public function register(array $data): array
    {
        $cityId = $data['city_id'] ?? City::active()->where('slug', 'sukkur')->value('id');

        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'phone' => $data['phone'] ?? null,
            'role' => 'customer',
            'city_id' => $cityId,
            'password' => Hash::make($data['password']),
            'is_active' => true,
        ]);

        $referralService = app(ReferralService::class);
        $referralService->ensureUserReferralCode($user);
        if (! empty($data['referral_code'])) {
            $referralService->attachUserReferral($user, $data['referral_code'], 'customer');
        }

        $token = $user->createToken('bitebox-web')->plainTextToken;

        return [
            'user' => $user->fresh()->load('city'),
            'token' => $token,
        ];
    }

    public function login(array $data): array
    {
        $user = User::where('email', $data['email'])->first();

        if (! $user || ! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        if (! $user->is_active) {
            $reason = $user->blocked_reason
                ? "This account has been blocked: {$user->blocked_reason}"
                : 'This account has been blocked or deactivated by Super Admin.';
            throw ValidationException::withMessages([
                'email' => [$reason],
            ]);
        }

        $isWebHeader = strtolower((string) request()->header('X-Client-Platform')) === 'web';
        $abilities = $isWebHeader ? ['portal:web'] : ['portal:mobile'];
        $token = $user->createToken($data['device_name'] ?? ($isWebHeader ? 'bitebox-web' : 'bitebox-mobile'), $abilities)->plainTextToken;

        return [
            'user' => $user->load('city'),
            'token' => $token,
        ];
    }

    public function logout(User $user): void
    {
        $user->currentAccessToken()?->delete();
    }

    public function updateProfile(User $user, array $data): User
    {
        $user->update(array_filter([
            'name' => $data['name'] ?? null,
            'phone' => $data['phone'] ?? null,
            'city_id' => $data['city_id'] ?? null,
        ], fn ($value) => $value !== null));

        return $user->fresh()->load('city');
    }
}
