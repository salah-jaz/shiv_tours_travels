<?php

namespace App\Http\Controllers;

use App\Models\DeskSession;
use App\Models\DeskUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AuthController extends Controller
{
    private const ALL_MODULES = [
        'Overview',
        'Bookings',
        'Strangers Trips',
        'Leads',
        'Customers',
        'Trip Builder',
        'Quotes',
        'Travel Packages',
        'Destinations',
        'Vendors',
        'Finance',
        'Reports',
        'Users',
    ];

    private const ASSIGNABLE_MODULES = [
        'Overview',
        'Bookings',
        'Strangers Trips',
        'Leads',
        'Customers',
        'Trip Builder',
        'Quotes',
        'Travel Packages',
        'Destinations',
        'Vendors',
        'Finance',
        'Reports',
    ];

    private function defaultUsers(): array
    {
        return [
            [
                'id' => 'USR-001',
                'name' => 'Shiv Admin',
                'username' => 'admin',
                'email' => 'admin@shivtravels.com',
                'phone' => '+91 98400 00001',
                'designation' => 'Agency Administrator',
                'role' => 'admin',
                'password' => 'admin123',
                'status' => 'Active',
                'allowedModules' => self::ALL_MODULES,
                'createdAt' => '01 Dec 2026',
            ],
            [
                'id' => 'USR-101',
                'name' => 'Irfan',
                'username' => 'irfan',
                'email' => 'irfan@shivtravels.com',
                'phone' => '+91 98400 10011',
                'designation' => 'Senior Travel Consultant',
                'role' => 'user',
                'password' => 'user123',
                'status' => 'Active',
                'allowedModules' => ['Overview', 'Leads', 'Quotes', 'Customers', 'Bookings'],
                'createdAt' => '01 Dec 2026',
            ],
            [
                'id' => 'USR-102',
                'name' => 'Ananya',
                'username' => 'ananya',
                'email' => 'ananya@shivtravels.com',
                'phone' => '+91 98400 10022',
                'designation' => 'Lead Executive',
                'role' => 'user',
                'password' => 'user123',
                'status' => 'Active',
                'allowedModules' => ['Leads', 'Travel Packages', 'Destinations'],
                'createdAt' => '01 Dec 2026',
            ],
        ];
    }

    private function ensureDefaultUsers(): void
    {
        if (DeskUser::query()->exists()) {
            return;
        }

        $this->replaceUsers($this->defaultUsers());
    }

    private function normalizeModules(string $role, array $modules): array
    {
        if ($role === 'admin') {
            return self::ALL_MODULES;
        }

        $cleaned = [];
        foreach ($modules as $mod) {
            $name = (string) $mod;
            if (in_array($name, self::ASSIGNABLE_MODULES, true) && ! in_array($name, $cleaned, true)) {
                $cleaned[] = $name;
            }
        }

        return $cleaned;
    }

    private function presentUser(DeskUser $row): array
    {
        return array_filter([
            'id' => $row->id,
            'name' => $row->name,
            'username' => $row->username,
            'email' => $row->email,
            'phone' => $row->phone,
            'designation' => $row->designation,
            'role' => $row->role,
            'password' => $row->password,
            'status' => $row->status,
            'allowedModules' => $row->allowed_modules ?? [],
            'createdAt' => $row->created_label,
        ], fn ($value) => $value !== null);
    }

    private function presentSession(?DeskSession $session): ?array
    {
        if (! $session) {
            return null;
        }

        return array_filter([
            'userId' => $session->user_id,
            'signedInAt' => $session->signed_in_at,
            'impersonatedByUserId' => $session->impersonated_by_user_id,
        ], fn ($value) => $value !== null);
    }

    private function replaceUsers(array $inputUsers): array
    {
        $rows = array_values(array_filter($inputUsers, fn ($u) => is_array($u) && ! empty($u['id'])));
        if ($rows === []) {
            $rows = $this->defaultUsers();
        }

        $hasActiveAdmin = false;
        foreach ($rows as &$user) {
            $role = ($user['role'] ?? 'user') === 'admin' ? 'admin' : 'user';
            $status = ($user['status'] ?? 'Active') === 'Inactive' ? 'Inactive' : 'Active';
            $user['role'] = $role;
            $user['status'] = $status;
            $user['allowedModules'] = $this->normalizeModules($role, $user['allowedModules'] ?? []);
            if ($role === 'admin' && $status === 'Active') {
                $hasActiveAdmin = true;
            }
        }
        unset($user);

        if (! $hasActiveAdmin) {
            $rootFound = false;
            foreach ($rows as &$user) {
                if ($user['id'] === 'USR-001') {
                    $user['role'] = 'admin';
                    $user['status'] = 'Active';
                    $user['allowedModules'] = self::ALL_MODULES;
                    $rootFound = true;
                    break;
                }
            }
            unset($user);
            if (! $rootFound) {
                array_unshift($rows, $this->defaultUsers()[0]);
            }
        }

        DB::transaction(function () use ($rows) {
            DeskUser::query()->delete();
            foreach ($rows as $index => $user) {
                DeskUser::query()->create([
                    'id' => mb_substr((string) $user['id'], 0, 32),
                    'position' => $index,
                    'name' => trim((string) ($user['name'] ?? '')),
                    'username' => trim((string) ($user['username'] ?? '')),
                    'email' => trim((string) ($user['email'] ?? '')),
                    'phone' => isset($user['phone']) && trim((string) $user['phone']) !== '' ? trim((string) $user['phone']) : null,
                    'designation' => isset($user['designation']) && trim((string) $user['designation']) !== '' ? trim((string) $user['designation']) : null,
                    'role' => $user['role'],
                    'password' => (string) ($user['password'] ?? ''),
                    'status' => $user['status'],
                    'allowed_modules' => $user['allowedModules'],
                    'created_label' => trim((string) ($user['createdAt'] ?? now()->format('d M Y'))),
                ]);
            }
        });

        return DeskUser::query()->orderBy('position')->get()->map(fn (DeskUser $row) => $this->presentUser($row))->values()->all();
    }

    public function session(): JsonResponse
    {
        $this->ensureDefaultUsers();

        $users = DeskUser::query()->orderBy('position')->get()->map(fn (DeskUser $row) => $this->presentUser($row))->values()->all();
        $sessionRow = DeskSession::query()->find('active');

        if ($sessionRow) {
            $validUser = DeskUser::query()->where('id', $sessionRow->user_id)->where('status', 'Active')->exists();
            if (! $validUser) {
                $sessionRow->delete();
                $sessionRow = null;
            }
        }

        return response()->json([
            'users' => $users,
            'session' => $this->presentSession($sessionRow),
        ]);
    }

    public function login(Request $request): JsonResponse
    {
        $this->ensureDefaultUsers();

        $identifier = strtolower(trim((string) $request->input('identifier', '')));
        $password = (string) $request->input('password', '');

        if ($identifier === '' || $password === '') {
            return response()->json([
                'ok' => false,
                'error' => 'Enter both your email or username and password.',
            ], 422);
        }

        $matched = DeskUser::query()
            ->get()
            ->first(fn (DeskUser $user) => strtolower(trim($user->email)) === $identifier || strtolower(trim($user->username)) === $identifier);

        if (! $matched || $matched->password !== $password) {
            return response()->json([
                'ok' => false,
                'error' => 'Invalid credentials. Check your email/username and password.',
            ], 401);
        }

        if ($matched->status !== 'Active') {
            return response()->json([
                'ok' => false,
                'error' => 'This user account is currently inactive. Contact your administrator.',
            ], 403);
        }

        $signedInAt = now()->toISOString();
        DeskSession::query()->updateOrCreate(
            ['id' => 'active'],
            [
                'user_id' => $matched->id,
                'impersonated_by_user_id' => null,
                'signed_in_at' => $signedInAt,
            ],
        );

        return response()->json([
            'ok' => true,
            'user' => $this->presentUser($matched),
            'session' => [
                'userId' => $matched->id,
                'signedInAt' => $signedInAt,
            ],
        ]);
    }

    public function setSession(Request $request): JsonResponse
    {
        $this->ensureDefaultUsers();

        $userId = trim((string) $request->input('userId', ''));
        if ($userId === '') {
            DeskSession::query()->where('id', 'active')->delete();

            return response()->json(['ok' => true, 'session' => null]);
        }

        $impersonatedBy = $request->input('impersonatedByUserId');
        $impersonatedBy = is_string($impersonatedBy) && trim($impersonatedBy) !== '' ? trim($impersonatedBy) : null;
        $signedInAt = trim((string) $request->input('signedInAt', '')) ?: now()->toISOString();

        DeskSession::query()->updateOrCreate(
            ['id' => 'active'],
            [
                'user_id' => $userId,
                'impersonated_by_user_id' => $impersonatedBy,
                'signed_in_at' => $signedInAt,
            ],
        );

        $sessionRow = DeskSession::query()->find('active');

        return response()->json([
            'ok' => true,
            'session' => $this->presentSession($sessionRow),
        ]);
    }

    public function logout(): JsonResponse
    {
        DeskSession::query()->where('id', 'active')->delete();

        return response()->json(['ok' => true]);
    }

    public function updateUsers(Request $request): JsonResponse
    {
        $request->validate([
            'users' => ['required', 'array'],
            'users.*.id' => ['required', 'string', 'max:32'],
        ]);

        $users = $this->replaceUsers($request->input('users', []));

        return response()->json(['users' => $users]);
    }
}
