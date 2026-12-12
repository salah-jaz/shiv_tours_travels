<?php

namespace App\Http\Controllers;

use App\Services\DeskStore;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DeskController extends Controller
{
    public function __construct(private readonly DeskStore $desk) {}

    public function show(): JsonResponse
    {
        return response()->json($this->desk->snapshot());
    }

    public function update(Request $request): JsonResponse
    {
        $request->validate([
            'packages' => ['present', 'array'],
            'packages.*.id' => ['required', 'string', 'max:32'],
            'vendors' => ['present', 'array'],
            'vendors.*.id' => ['required', 'string', 'max:32'],
            'customers' => ['present', 'array'],
            'customers.*.id' => ['required', 'string', 'max:32'],
            'leads' => ['present', 'array'],
            'leads.*.id' => ['required', 'string', 'max:32'],
            'quotes' => ['present', 'array'],
            'quotes.*.id' => ['required', 'string', 'max:32'],
            'bookings' => ['present', 'array'],
            'bookings.*.id' => ['required', 'string', 'max:32'],
            'payments' => ['present', 'array'],
            'payments.*.id' => ['required', 'string', 'max:32'],
            'accounts' => ['present', 'array'],
            'accounts.*.id' => ['required', 'string', 'max:32'],
            'accountTransactions' => ['present', 'array'],
            'accountTransactions.*.id' => ['required', 'string', 'max:32'],
            'groupTrips' => ['sometimes', 'array'],
            'groupTrips.*.id' => ['required', 'string', 'max:32'],
            'expenses' => ['sometimes', 'array'],
            'expenses.*.id' => ['required', 'string', 'max:32'],
            'incomes' => ['sometimes', 'array'],
            'incomes.*.id' => ['required', 'string', 'max:32'],
        ]);

        $this->desk->replace($request->only([
            'packages',
            'vendors',
            'customers',
            'leads',
            'quotes',
            'bookings',
            'payments',
            'accounts',
            'accountTransactions',
            'groupTrips',
            'expenses',
            'incomes',
        ]));

        return response()->json($this->desk->snapshot());
    }
}
