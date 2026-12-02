<?php

namespace App\Services;

use App\Models\Account;
use App\Models\AccountTransaction;
use App\Models\Booking;
use App\Models\Customer;
use App\Models\CustomerMember;
use App\Models\GroupTrip;
use App\Models\GroupTripMember;
use App\Models\Lead;
use App\Models\MemberDocument;
use App\Models\Payment;
use App\Models\Quote;
use App\Models\TravelPackage;
use App\Models\Vendor;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class DeskStore
{
    public const MODULE_SLUGS = [
        'overview',
        'bookings',
        'group-trips',
        'strangers-trips',
        'leads',
        'customers',
        'trip-builder',
        'quotes',
        'packages',
        'destinations',
        'vendors',
        'finance',
        'reports',
    ];

    public const DESK_KEYS = [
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
    ];

    public function normalizeModule(string $module): string
    {
        $slug = strtolower(trim($module));

        return $slug === 'strangers-trips' ? 'group-trips' : $slug;
    }

    public function moduleSnapshot(string $module, bool $includeDesk = false): array
    {
        $normalized = $this->normalizeModule($module);
        $snapshot = $this->snapshot();

        $payload = match ($normalized) {
            'overview' => [
                'module' => 'overview',
                'summary' => $this->buildSummary($snapshot),
                'bookings' => $snapshot['bookings'],
                'leads' => $snapshot['leads'],
                'quotes' => $snapshot['quotes'],
                'payments' => $snapshot['payments'],
                'accounts' => $snapshot['accounts'],
                'accountTransactions' => $snapshot['accountTransactions'],
                'groupTrips' => $snapshot['groupTrips'],
            ],
            'bookings' => [
                'module' => 'bookings',
                'count' => count($snapshot['bookings']),
                'bookings' => $snapshot['bookings'],
            ],
            'group-trips' => [
                'module' => 'group-trips',
                'count' => count($snapshot['groupTrips']),
                'groupTrips' => $snapshot['groupTrips'],
            ],
            'leads' => [
                'module' => 'leads',
                'count' => count($snapshot['leads']),
                'leads' => $snapshot['leads'],
            ],
            'customers' => [
                'module' => 'customers',
                'count' => count($snapshot['customers']),
                'customers' => $snapshot['customers'],
            ],
            'trip-builder' => [
                'module' => 'trip-builder',
                'packages' => $snapshot['packages'],
                'vendors' => $snapshot['vendors'],
                'leads' => $snapshot['leads'],
                'quotes' => $snapshot['quotes'],
            ],
            'quotes' => [
                'module' => 'quotes',
                'count' => count($snapshot['quotes']),
                'quotes' => $snapshot['quotes'],
            ],
            'packages' => [
                'module' => 'packages',
                'count' => count($snapshot['packages']),
                'packages' => $snapshot['packages'],
            ],
            'destinations' => (function () use ($snapshot): array {
                $destinations = $this->buildDestinations(
                    $snapshot['packages'],
                    $snapshot['vendors'],
                    $snapshot['bookings'],
                );

                return [
                    'module' => 'destinations',
                    'count' => count($destinations),
                    'destinations' => $destinations,
                ];
            })(),
            'vendors' => [
                'module' => 'vendors',
                'count' => count($snapshot['vendors']),
                'vendors' => $snapshot['vendors'],
            ],
            'finance' => [
                'module' => 'finance',
                'accounts' => $snapshot['accounts'],
                'accountTransactions' => $snapshot['accountTransactions'],
                'payments' => $snapshot['payments'],
            ],
            'reports' => [
                'module' => 'reports',
                'summary' => $this->buildSummary($snapshot),
                'bookings' => $snapshot['bookings'],
                'payments' => $snapshot['payments'],
                'packages' => $snapshot['packages'],
                'vendors' => $snapshot['vendors'],
                'leads' => $snapshot['leads'],
                'quotes' => $snapshot['quotes'],
                'accounts' => $snapshot['accounts'],
                'accountTransactions' => $snapshot['accountTransactions'],
                'groupTrips' => $snapshot['groupTrips'],
            ],
            default => [
                'module' => $normalized,
                ...$snapshot,
            ],
        };

        if ($includeDesk) {
            return array_merge($snapshot, $payload);
        }

        return $payload;
    }

    public function replaceModule(string $module, array $input): array
    {
        $current = $this->snapshot();
        $merged = $current;

        foreach (self::DESK_KEYS as $key) {
            if (array_key_exists($key, $input)) {
                $merged[$key] = $input[$key];
            }
        }

        $this->replace($merged);

        return $merged;
    }

    public function snapshot(): array
    {
        $this->ensureDefaultCashAccount();

        $membersByCustomer = CustomerMember::query()
            ->orderBy('position')
            ->get()
            ->groupBy('customer_id');
        $docsByMember = MemberDocument::query()
            ->orderBy('position')
            ->get()
            ->groupBy('member_id');
        $membersByGroupTrip = GroupTripMember::query()
            ->orderBy('position')
            ->get()
            ->groupBy('group_trip_id');

        return [
            'packages' => TravelPackage::query()->orderBy('position')->get()->map(fn (TravelPackage $row) => $this->presentPackage($row))->values()->all(),
            'vendors' => Vendor::query()->orderBy('position')->get()->map(fn (Vendor $row) => $this->presentVendor($row))->values()->all(),
            'customers' => Customer::query()->orderBy('position')->get()->map(fn (Customer $row) => $this->presentCustomer($row, $membersByCustomer, $docsByMember))->values()->all(),
            'leads' => Lead::query()->orderBy('position')->get()->map(fn (Lead $row) => $this->presentLead($row))->values()->all(),
            'quotes' => Quote::query()->orderBy('position')->get()->map(fn (Quote $row) => $this->presentQuote($row))->values()->all(),
            'bookings' => Booking::query()->orderBy('position')->get()->map(fn (Booking $row) => $this->presentBooking($row))->values()->all(),
            'payments' => Payment::query()->orderBy('position')->get()->map(fn (Payment $row) => $this->presentPayment($row))->values()->all(),
            'accounts' => Account::query()->orderBy('position')->get()->map(fn (Account $row) => $this->presentAccount($row))->values()->all(),
            'accountTransactions' => AccountTransaction::query()->orderBy('position')->get()->map(fn (AccountTransaction $row) => $this->presentTransaction($row))->values()->all(),
            'groupTrips' => GroupTrip::query()->orderBy('position')->get()->map(fn (GroupTrip $row) => $this->presentGroupTrip($row, $membersByGroupTrip))->values()->all(),
        ];
    }

    public function replace(array $desk): void
    {
        DB::transaction(function () use ($desk) {
            AccountTransaction::query()->delete();
            Payment::query()->delete();
            Booking::query()->delete();
            Quote::query()->delete();
            Lead::query()->delete();
            MemberDocument::query()->delete();
            CustomerMember::query()->delete();
            Customer::query()->delete();
            Account::query()->delete();
            Vendor::query()->delete();
            TravelPackage::query()->delete();

            foreach ($this->rows($desk['packages'] ?? []) as $index => $row) {
                TravelPackage::query()->create([
                    'id' => $this->id($row),
                    'position' => $index,
                    'country' => $this->text($row, 'country'),
                    'title' => $this->text($row, 'title'),
                    'category' => $this->nullable($row, 'category'),
                    'departure_city' => $this->nullable($row, 'departureCity'),
                    'hotel_category' => $this->nullable($row, 'hotelCategory'),
                    'meal_plan' => $this->nullable($row, 'mealPlan'),
                    'pricing_basis' => $this->nullable($row, 'pricingBasis'),
                    'min_pax' => isset($row['minPax']) && (int) $row['minPax'] > 0 ? (int) $row['minPax'] : null,
                    'nights' => max(1, (int) ($row['nights'] ?? 1)),
                    'days' => max(1, (int) ($row['days'] ?? 1)),
                    'price' => $this->money($row['price'] ?? 0),
                    'bookings' => max(0, (int) ($row['bookings'] ?? 0)),
                    'status' => ($row['status'] ?? '') === 'Published' ? 'Published' : 'Draft',
                    'image_key' => $this->text($row, 'imageKey', 'dubai'),
                    'inclusions' => array_values(array_map('strval', $row['inclusions'] ?? [])),
                    'exclusions' => $this->stringList($row['exclusions'] ?? null),
                    'expenses' => $this->packageExpenseMap($row['expenses'] ?? null),
                    'charges' => $this->packageChargeMap($row['charges'] ?? null),
                    'custom_expenses' => $this->customExpenses($row['customExpenses'] ?? null),
                    'cost_total' => $this->money($row['costTotal'] ?? 0),
                    'notes' => $this->nullable($row, 'notes'),
                ]);
            }

            foreach ($this->rows($desk['customers'] ?? []) as $index => $row) {
                $customerId = $this->id($row);
                Customer::query()->create([
                    'id' => $customerId,
                    'position' => $index,
                    'name' => $this->text($row, 'name'),
                    'initials' => $this->text($row, 'initials'),
                    'email' => $this->nullable($row, 'email'),
                    'phone' => $this->nullable($row, 'phone'),
                    'dob' => $this->nullable($row, 'dob'),
                    'nationality' => $this->nullable($row, 'nationality'),
                    'city' => $this->nullable($row, 'city'),
                    'address' => $this->nullable($row, 'address'),
                    'emergency_contact' => $this->nullable($row, 'emergencyContact'),
                    'trips' => max(0, (int) ($row['trips'] ?? 0)),
                    'spent' => $this->money($row['spent'] ?? 0),
                    'next_trip' => $this->nullable($row, 'nextTrip'),
                    'lead_id' => $this->nullable($row, 'leadId'),
                    'required_docs' => $this->stringList($row['requiredDocs'] ?? null),
                ]);

                foreach ($this->rows($row['members'] ?? []) as $memberIndex => $member) {
                    $memberId = $this->id($member);
                    CustomerMember::query()->create([
                        'id' => $memberId,
                        'customer_id' => $customerId,
                        'position' => $memberIndex,
                        'name' => $this->text($member, 'name'),
                        'relation' => $this->text($member, 'relation', 'Self'),
                        'phone' => $this->nullable($member, 'phone'),
                        'email' => $this->nullable($member, 'email'),
                        'dob' => $this->nullable($member, 'dob'),
                        'gender' => $this->nullable($member, 'gender'),
                        'nationality' => $this->nullable($member, 'nationality'),
                        'passport_number' => $this->nullable($member, 'passportNumber'),
                        'passport_expiry' => $this->nullable($member, 'passportExpiry'),
                        'aadhar_number' => $this->nullable($member, 'aadharNumber'),
                        'pan_number' => $this->nullable($member, 'panNumber'),
                        'notes' => $this->nullable($member, 'notes'),
                    ]);

                    foreach ($this->rows($member['documents'] ?? []) as $docIndex => $doc) {
                        MemberDocument::query()->create([
                            'id' => $this->id($doc),
                            'member_id' => $memberId,
                            'customer_id' => $customerId,
                            'position' => $docIndex,
                            'type' => $this->text($doc, 'type', 'Other'),
                            'label' => $this->nullable($doc, 'label'),
                            'doc_number' => $this->nullable($doc, 'number'),
                            'expiry_date' => $this->nullable($doc, 'expiryDate'),
                            'file_name' => $this->nullable($doc, 'fileName'),
                            'mime_type' => $this->nullable($doc, 'mimeType'),
                            'file_url' => $this->nullable($doc, 'fileUrl'),
                            'uploaded_at' => $this->nullable($doc, 'uploadedAt'),
                            'notes' => $this->nullable($doc, 'notes'),
                        ]);
                    }
                }
            }

            foreach ($this->rows($desk['leads'] ?? []) as $index => $row) {
                $adults = isset($row['adults']) ? max(0, (int) $row['adults']) : null;
                $children = isset($row['children']) ? max(0, (int) $row['children']) : null;
                $infants = isset($row['infants']) ? max(0, (int) $row['infants']) : null;
                $travellers = max(
                    1,
                    (int) ($row['travellers'] ?? (($adults ?? 0) + ($children ?? 0) + ($infants ?? 0) ?: 1)),
                );

                Lead::query()->create([
                    'id' => $this->id($row),
                    'position' => $index,
                    'name' => $this->text($row, 'name'),
                    'email' => $this->nullable($row, 'email'),
                    'phone' => $this->nullable($row, 'phone'),
                    'whatsapp' => $this->nullable($row, 'whatsapp'),
                    'city' => $this->nullable($row, 'city'),
                    'company' => $this->nullable($row, 'company'),
                    'destination' => $this->text($row, 'destination'),
                    'departure_city' => $this->nullable($row, 'departureCity'),
                    'trip_type' => $this->nullable($row, 'tripType'),
                    'travel_date' => $this->nullable($row, 'travelDate'),
                    'return_date' => $this->nullable($row, 'returnDate'),
                    'nights' => isset($row['nights']) && (int) $row['nights'] > 0 ? (int) $row['nights'] : null,
                    'budget' => $this->money($row['budget'] ?? 0),
                    'budget_type' => $this->nullable($row, 'budgetType'),
                    'travellers' => $travellers,
                    'adults' => $adults,
                    'children' => $children,
                    'infants' => $infants,
                    'hotel_category' => $this->nullable($row, 'hotelCategory'),
                    'meal_plan' => $this->nullable($row, 'mealPlan'),
                    'package_id' => $this->nullable($row, 'packageId'),
                    'visa_required' => $this->nullable($row, 'visaRequired'),
                    'flight_required' => $this->nullable($row, 'flightRequired'),
                    'source' => $this->enum(
                        $row['source'] ?? 'Walk-in',
                        ['Website', 'Referral', 'Walk-in', 'Instagram', 'WhatsApp', 'Phone Call', 'Google Ads', 'Corporate'],
                        'Walk-in',
                    ),
                    'priority' => $this->nullable($row, 'priority'),
                    'assigned_to' => $this->nullable($row, 'assignedTo'),
                    'status' => $this->enum($row['status'] ?? 'New', ['New', 'Contacted', 'Qualified', 'Proposal sent', 'Won', 'Lost'], 'New'),
                    'lost_reason' => $this->nullable($row, 'lostReason'),
                    'notes' => $this->nullable($row, 'notes'),
                    'follow_ups' => $this->leadFollowUps($row['followUps'] ?? null),
                    'created_label' => $this->text($row, 'createdAt'),
                    'follow_up' => $this->nullable($row, 'followUp'),
                    'follow_up_time' => $this->nullable($row, 'followUpTime'),
                    'follow_up_type' => $this->nullable($row, 'followUpType'),
                    'quote_id' => $this->nullable($row, 'quoteId'),
                    'booking_id' => $this->nullable($row, 'bookingId'),
                    'customer_id' => $this->nullable($row, 'customerId'),
                ]);
            }

            foreach ($this->rows($desk['quotes'] ?? []) as $index => $row) {
                Quote::query()->create([
                    'id' => $this->id($row),
                    'position' => $index,
                    'lead_id' => $this->nullable($row, 'leadId'),
                    'customer_name' => $this->text($row, 'customerName'),
                    'email' => $this->nullable($row, 'email'),
                    'phone' => $this->nullable($row, 'phone'),
                    'destination' => $this->text($row, 'destination'),
                    'travellers' => max(1, (int) ($row['travellers'] ?? 1)),
                    'travel_date' => $this->text($row, 'travelDate'),
                    'trip_title' => $this->text($row, 'tripTitle'),
                    'selling_price' => $this->money($row['sellingPrice'] ?? 0),
                    'cost_total' => $this->money($row['costTotal'] ?? 0),
                    'status' => $this->enum($row['status'] ?? 'Draft', ['Draft', 'Sent', 'Accepted', 'Declined'], 'Draft'),
                    'notes' => $this->nullable($row, 'notes'),
                    'created_label' => $this->text($row, 'createdAt'),
                    'booking_id' => $this->nullable($row, 'bookingId'),
                ]);
            }

            foreach ($this->rows($desk['bookings'] ?? []) as $index => $row) {
                Booking::query()->create([
                    'id' => $this->id($row),
                    'position' => $index,
                    'customer' => $this->text($row, 'customer'),
                    'initials' => $this->text($row, 'initials'),
                    'destination' => $this->text($row, 'destination'),
                    'travel_date' => $this->text($row, 'travelDate'),
                    'travellers' => max(1, (int) ($row['travellers'] ?? 1)),
                    'amount' => $this->money($row['amount'] ?? 0),
                    'paid' => $this->money($row['paid'] ?? 0),
                    'status' => $this->enum($row['status'] ?? 'Awaiting payment', ['Awaiting payment', 'Partially paid', 'Confirmed', 'Closed'], 'Awaiting payment'),
                    'lead_id' => $this->nullable($row, 'leadId'),
                    'quote_id' => $this->nullable($row, 'quoteId'),
                    'customer_id' => $this->nullable($row, 'customerId'),
                    'group_trip_id' => $this->nullable($row, 'groupTripId'),
                    'member_ids' => $this->stringList($row['memberIds'] ?? null),
                    'required_docs' => $this->stringList($row['requiredDocs'] ?? null),
                    'closed_at' => $this->nullable($row, 'closedAt'),
                ]);
            }

            foreach ($this->rows($desk['payments'] ?? []) as $index => $row) {
                Payment::query()->create([
                    'id' => $this->id($row),
                    'position' => $index,
                    'booking_id' => $this->text($row, 'bookingId'),
                    'account_id' => $this->nullable($row, 'accountId'),
                    'transaction_id' => $this->nullable($row, 'transactionId'),
                    'amount' => $this->money($row['amount'] ?? 0),
                    'method' => $this->enum($row['method'] ?? 'UPI', ['UPI', 'Bank transfer', 'Card', 'Cash'], 'UPI'),
                    'paid_at_label' => $this->text($row, 'paidAt'),
                    'note' => $this->nullable($row, 'note'),
                ]);
            }

            foreach ($this->rows($desk['vendors'] ?? []) as $index => $row) {
                Vendor::query()->create([
                    'id' => $this->id($row),
                    'position' => $index,
                    'name' => $this->text($row, 'name'),
                    'company' => $this->text($row, 'company'),
                    'email' => $this->nullable($row, 'email'),
                    'phone' => $this->nullable($row, 'phone'),
                    'rate_card' => $this->rateCard($row['rateCard'] ?? null),
                    'city' => $this->text($row, 'city'),
                    'country' => $this->text($row, 'country'),
                    'services' => array_values(array_map('strval', $row['services'] ?? [])),
                    'currency' => $this->text($row, 'currency', 'INR'),
                    'rate' => $this->money($row['rate'] ?? 0),
                    'terms' => $this->text($row, 'terms'),
                    'pending' => $this->money($row['pending'] ?? 0),
                    'rating' => $this->text($row, 'rating', 'New'),
                ]);
            }

            $accountRows = $this->rows($desk['accounts'] ?? []);
            $hasCashAccount = collect($accountRows)->contains(
                fn (array $row) => ($row['type'] ?? '') !== 'Bank'
            );

            if (! $hasCashAccount) {
                $cashId = collect($accountRows)->contains(fn (array $row) => $this->id($row) === 'AC-CASH')
                    ? 'AC-CASH-1'
                    : 'AC-CASH';
                $cashBalance = $this->computeAccountBalance($this->rows($desk['accountTransactions'] ?? []), $cashId);

                array_unshift($accountRows, [
                    'id' => $cashId,
                    'name' => 'Cash',
                    'type' => 'Cash',
                    'balance' => $cashBalance,
                    'createdAt' => now()->format('d M Y'),
                ]);
            }

            foreach ($accountRows as $index => $row) {
                Account::query()->create([
                    'id' => $this->id($row),
                    'position' => $index,
                    'name' => $this->text($row, 'name'),
                    'type' => ($row['type'] ?? '') === 'Bank' ? 'Bank' : 'Cash',
                    'bank_name' => $this->nullable($row, 'bankName'),
                    'account_number' => $this->nullable($row, 'accountNumber'),
                    'balance' => $this->money($row['balance'] ?? 0),
                    'created_label' => $this->text($row, 'createdAt'),
                ]);
            }

            foreach ($this->rows($desk['accountTransactions'] ?? []) as $index => $row) {
                AccountTransaction::query()->create([
                    'id' => $this->id($row),
                    'position' => $index,
                    'account_id' => $this->text($row, 'accountId'),
                    'payment_id' => $this->nullable($row, 'paymentId'),
                    'direction' => ($row['direction'] ?? '') === 'out' ? 'out' : 'in',
                    'amount' => $this->money($row['amount'] ?? 0),
                    'note' => $this->nullable($row, 'note'),
                    'kind' => ($row['kind'] ?? '') === 'opening' ? 'opening' : 'entry',
                    'created_label' => $this->text($row, 'createdAt'),
                ]);
            }

            if (array_key_exists('groupTrips', $desk)) {
                GroupTripMember::query()->delete();
                GroupTrip::query()->delete();

                foreach ($this->rows($desk['groupTrips'] ?? []) as $index => $row) {
                    $tripId = $this->id($row);
                    GroupTrip::query()->create([
                        'id' => $tripId,
                        'position' => $index,
                        'title' => $this->text($row, 'title'),
                        'destination' => $this->text($row, 'destination'),
                        'departure_city' => $this->nullable($row, 'departureCity'),
                        'departure_date' => $this->text($row, 'departureDate'),
                        'return_date' => $this->nullable($row, 'returnDate'),
                        'nights' => max(1, (int) ($row['nights'] ?? 4)),
                        'days' => max(1, (int) ($row['days'] ?? 5)),
                        'total_seats' => max(1, (int) ($row['totalSeats'] ?? 30)),
                        'min_seats' => isset($row['minSeats']) && (int) $row['minSeats'] > 0 ? (int) $row['minSeats'] : null,
                        'price_per_person' => $this->money($row['pricePerPerson'] ?? 0),
                        'token_amount' => isset($row['tokenAmount']) && (float) $row['tokenAmount'] > 0 ? $this->money($row['tokenAmount']) : null,
                        'captain_name' => $this->nullable($row, 'captainName'),
                        'captain_phone' => $this->nullable($row, 'captainPhone'),
                        'package_id' => $this->nullable($row, 'packageId'),
                        'status' => $this->enum($row['status'] ?? 'Announced', ['Announced', 'Filling Fast', 'Confirmed', 'Full', 'Departed', 'Completed', 'Cancelled'], 'Announced'),
                        'announcement_text' => $this->nullable($row, 'announcementText'),
                        'highlights' => $this->stringList($row['highlights'] ?? null),
                        'notes' => $this->nullable($row, 'notes'),
                        'image_key' => $this->nullable($row, 'imageKey'),
                        'created_label' => $this->text($row, 'createdAt', now()->format('d M Y')),
                    ]);

                    foreach ($this->rows($row['members'] ?? []) as $memberIndex => $member) {
                        GroupTripMember::query()->create([
                            'id' => $this->id($member),
                            'group_trip_id' => $tripId,
                            'position' => $memberIndex,
                            'name' => $this->text($member, 'name'),
                            'phone' => $this->text($member, 'phone'),
                            'email' => $this->nullable($member, 'email'),
                            'city' => $this->nullable($member, 'city'),
                            'gender' => $this->nullable($member, 'gender'),
                            'age' => isset($member['age']) && (int) $member['age'] > 0 ? (int) $member['age'] : null,
                            'seats' => max(1, (int) ($member['seats'] ?? 1)),
                            'room_preference' => $this->nullable($member, 'roomPreference'),
                            'total_amount' => $this->money($member['totalAmount'] ?? 0),
                            'paid_amount' => $this->money($member['paidAmount'] ?? 0),
                            'status' => $this->enum($member['status'] ?? 'Joined', ['Joined', 'Advance Paid', 'Confirmed', 'Waitlist', 'Cancelled'], 'Joined'),
                            'joined_at' => $this->text($member, 'joinedAt', now()->format('d M Y')),
                            'notes' => $this->nullable($member, 'notes'),
                            'customer_id' => $this->nullable($member, 'customerId'),
                            'booking_id' => $this->nullable($member, 'bookingId'),
                            'lead_id' => $this->nullable($member, 'leadId'),
                        ]);
                    }
                }
            }
        });
    }

    private function ensureDefaultCashAccount(): void
    {
        if (Account::query()->where('type', 'Cash')->exists()) {
            return;
        }

        DB::transaction(function () {
            if (Account::query()->where('type', 'Cash')->exists()) {
                return;
            }

            $cashId = Account::query()->where('id', 'AC-CASH')->exists()
                ? 'AC-CASH-1'
                : 'AC-CASH';

            $balance = AccountTransaction::query()
                ->where('account_id', $cashId)
                ->get()
                ->reduce(function (float $total, AccountTransaction $tx) {
                    $amount = max(0.0, (float) $tx->amount);

                    return $total + ($tx->direction === 'out' ? -$amount : $amount);
                }, 0.0);

            Account::query()->increment('position');

            Account::query()->create([
                'id' => $cashId,
                'position' => 0,
                'name' => 'Cash',
                'type' => 'Cash',
                'bank_name' => null,
                'account_number' => null,
                'balance' => $balance,
                'created_label' => now()->format('d M Y'),
            ]);
        });
    }

    private function computeAccountBalance(array $transactions, string $accountId): float
    {
        $balance = 0.0;

        foreach ($transactions as $tx) {
            if (($tx['accountId'] ?? '') !== $accountId) {
                continue;
            }
            $amount = max(0.0, $this->money($tx['amount'] ?? 0));
            $balance += ($tx['direction'] ?? '') === 'out' ? -$amount : $amount;
        }

        return $balance;
    }

    private function presentPackage(TravelPackage $row): array
    {
        return $this->compact([
            'id' => $row->id,
            'country' => $row->country,
            'title' => $row->title,
            'category' => $row->category,
            'departureCity' => $row->departure_city,
            'hotelCategory' => $row->hotel_category,
            'mealPlan' => $row->meal_plan,
            'pricingBasis' => $row->pricing_basis,
            'minPax' => $row->min_pax !== null ? (int) $row->min_pax : null,
            'nights' => (int) $row->nights,
            'days' => (int) $row->days,
            'price' => $this->number($row->price),
            'bookings' => (int) $row->bookings,
            'status' => $row->status,
            'imageKey' => $row->image_key,
            'inclusions' => $row->inclusions ?? [],
            'exclusions' => $row->exclusions,
            'expenses' => $row->expenses,
            'charges' => $row->charges,
            'customExpenses' => $row->custom_expenses,
            'costTotal' => (float) $row->cost_total > 0 ? $this->number($row->cost_total) : null,
            'notes' => $row->notes,
        ]);
    }

    private function presentVendor(Vendor $row): array
    {
        return $this->compact([
            'id' => $row->id,
            'name' => $row->name,
            'company' => $row->company,
            'email' => $row->email,
            'phone' => $row->phone,
            'rateCard' => $row->rate_card,
            'city' => $row->city,
            'country' => $row->country,
            'services' => $row->services ?? [],
            'currency' => $row->currency,
            'rate' => $this->number($row->rate),
            'terms' => $row->terms,
            'pending' => $this->number($row->pending),
            'rating' => $row->rating,
        ]);
    }

    private function presentCustomer(Customer $row, Collection $membersByCustomer, Collection $docsByMember): array
    {
        $members = ($membersByCustomer->get($row->id) ?? collect())
            ->map(fn (CustomerMember $member) => $this->presentMember($member, $docsByMember))
            ->values()
            ->all();

        return $this->compact([
            'id' => $row->id,
            'name' => $row->name,
            'initials' => $row->initials,
            'email' => $row->email ?? '',
            'phone' => $row->phone ?? '',
            'dob' => $row->dob,
            'nationality' => $row->nationality,
            'city' => $row->city,
            'address' => $row->address,
            'emergencyContact' => $row->emergency_contact,
            'trips' => (int) $row->trips,
            'spent' => $this->number($row->spent),
            'nextTrip' => $row->next_trip ?? '',
            'leadId' => $row->lead_id,
            'requiredDocs' => $row->required_docs,
            'members' => $members,
        ]);
    }

    private function presentMember(CustomerMember $row, Collection $docsByMember): array
    {
        $documents = ($docsByMember->get($row->id) ?? collect())
            ->map(fn (MemberDocument $doc) => $this->presentDocument($doc))
            ->values()
            ->all();

        return $this->compact([
            'id' => $row->id,
            'name' => $row->name,
            'relation' => $row->relation,
            'phone' => $row->phone,
            'email' => $row->email,
            'dob' => $row->dob,
            'gender' => $row->gender,
            'nationality' => $row->nationality,
            'passportNumber' => $row->passport_number,
            'passportExpiry' => $row->passport_expiry,
            'aadharNumber' => $row->aadhar_number,
            'panNumber' => $row->pan_number,
            'notes' => $row->notes,
            'documents' => $documents,
        ]);
    }

    private function presentDocument(MemberDocument $row): array
    {
        return $this->compact([
            'id' => $row->id,
            'type' => $row->type,
            'label' => $row->label,
            'number' => $row->doc_number,
            'expiryDate' => $row->expiry_date,
            'fileName' => $row->file_name,
            'mimeType' => $row->mime_type,
            'fileUrl' => $row->file_url,
            'uploadedAt' => $row->uploaded_at,
            'notes' => $row->notes,
        ]);
    }

    private function presentLead(Lead $row): array
    {
        return $this->compact([
            'id' => $row->id,
            'name' => $row->name,
            'email' => $row->email ?? '',
            'phone' => $row->phone ?? '',
            'whatsapp' => $row->whatsapp,
            'city' => $row->city,
            'company' => $row->company,
            'destination' => $row->destination,
            'departureCity' => $row->departure_city,
            'tripType' => $row->trip_type,
            'travelDate' => $row->travel_date,
            'returnDate' => $row->return_date,
            'nights' => $row->nights !== null ? (int) $row->nights : null,
            'budget' => $this->number($row->budget),
            'budgetType' => $row->budget_type,
            'travellers' => (int) $row->travellers,
            'adults' => $row->adults !== null ? (int) $row->adults : null,
            'children' => $row->children !== null ? (int) $row->children : null,
            'infants' => $row->infants !== null ? (int) $row->infants : null,
            'hotelCategory' => $row->hotel_category,
            'mealPlan' => $row->meal_plan,
            'packageId' => $row->package_id,
            'visaRequired' => $row->visa_required,
            'flightRequired' => $row->flight_required,
            'source' => $row->source,
            'priority' => $row->priority,
            'assignedTo' => $row->assigned_to,
            'status' => $row->status,
            'lostReason' => $row->lost_reason,
            'notes' => $row->notes ?? '',
            'followUps' => $row->follow_ups,
            'createdAt' => $row->created_label,
            'followUp' => $row->follow_up ?? '—',
            'followUpTime' => $row->follow_up_time,
            'followUpType' => $row->follow_up_type,
            'quoteId' => $row->quote_id,
            'bookingId' => $row->booking_id,
            'customerId' => $row->customer_id,
        ]);
    }

    private function presentQuote(Quote $row): array
    {
        return $this->compact([
            'id' => $row->id,
            'leadId' => $row->lead_id ?? '',
            'customerName' => $row->customer_name,
            'email' => $row->email ?? '',
            'phone' => $row->phone ?? '',
            'destination' => $row->destination,
            'travellers' => (int) $row->travellers,
            'travelDate' => $row->travel_date,
            'tripTitle' => $row->trip_title,
            'sellingPrice' => $this->number($row->selling_price),
            'costTotal' => $this->number($row->cost_total),
            'status' => $row->status,
            'notes' => $row->notes ?? '',
            'createdAt' => $row->created_label,
            'bookingId' => $row->booking_id,
        ]);
    }

    private function presentBooking(Booking $row): array
    {
        return $this->compact([
            'id' => $row->id,
            'customer' => $row->customer,
            'initials' => $row->initials,
            'destination' => $row->destination,
            'travelDate' => $row->travel_date,
            'travellers' => (int) $row->travellers,
            'amount' => $this->number($row->amount),
            'paid' => $this->number($row->paid),
            'status' => $row->status,
            'leadId' => $row->lead_id,
            'quoteId' => $row->quote_id,
            'customerId' => $row->customer_id,
            'groupTripId' => $row->group_trip_id,
            'memberIds' => $row->member_ids,
            'requiredDocs' => $row->required_docs,
            'closedAt' => $row->closed_at,
        ]);
    }

    private function presentPayment(Payment $row): array
    {
        return $this->compact([
            'id' => $row->id,
            'bookingId' => $row->booking_id,
            'accountId' => $row->account_id,
            'transactionId' => $row->transaction_id,
            'amount' => $this->number($row->amount),
            'method' => $row->method,
            'paidAt' => $row->paid_at_label,
            'note' => $row->note ?? '',
        ]);
    }

    private function presentAccount(Account $row): array
    {
        return $this->compact([
            'id' => $row->id,
            'name' => $row->name,
            'type' => $row->type,
            'bankName' => $row->bank_name,
            'accountNumber' => $row->account_number,
            'balance' => $this->number($row->balance),
            'createdAt' => $row->created_label,
        ]);
    }

    private function presentTransaction(AccountTransaction $row): array
    {
        return $this->compact([
            'id' => $row->id,
            'accountId' => $row->account_id,
            'paymentId' => $row->payment_id,
            'direction' => $row->direction,
            'amount' => $this->number($row->amount),
            'note' => $row->note ?? '',
            'kind' => $row->kind,
            'createdAt' => $row->created_label,
        ]);
    }

    private function presentGroupTrip(GroupTrip $row, Collection $membersByGroupTrip): array
    {
        $members = $membersByGroupTrip->get($row->id, collect())
            ->map(fn (GroupTripMember $member) => $this->presentGroupTripMember($member))
            ->values()
            ->all();

        return $this->compact([
            'id' => $row->id,
            'title' => $row->title,
            'destination' => $row->destination,
            'departureCity' => $row->departure_city,
            'departureDate' => $row->departure_date,
            'returnDate' => $row->return_date,
            'nights' => (int) $row->nights,
            'days' => (int) $row->days,
            'totalSeats' => (int) $row->total_seats,
            'minSeats' => $row->min_seats !== null ? (int) $row->min_seats : null,
            'pricePerPerson' => $this->number($row->price_per_person),
            'tokenAmount' => $row->token_amount !== null ? $this->number($row->token_amount) : null,
            'captainName' => $row->captain_name,
            'captainPhone' => $row->captain_phone,
            'packageId' => $row->package_id,
            'status' => $row->status,
            'announcementText' => $row->announcement_text,
            'highlights' => $row->highlights ?? [],
            'notes' => $row->notes,
            'imageKey' => $row->image_key,
            'createdAt' => $row->created_label,
            'members' => $members,
        ]);
    }

    private function presentGroupTripMember(GroupTripMember $row): array
    {
        return $this->compact([
            'id' => $row->id,
            'name' => $row->name,
            'phone' => $row->phone,
            'email' => $row->email,
            'city' => $row->city,
            'gender' => $row->gender,
            'age' => $row->age !== null ? (int) $row->age : null,
            'seats' => (int) $row->seats,
            'roomPreference' => $row->room_preference,
            'totalAmount' => $this->number($row->total_amount),
            'paidAmount' => $this->number($row->paid_amount),
            'status' => $row->status,
            'joinedAt' => $row->joined_at,
            'notes' => $row->notes,
            'customerId' => $row->customer_id,
            'bookingId' => $row->booking_id,
            'leadId' => $row->lead_id,
        ]);
    }

    private function rows(array $rows): array
    {
        $seen = [];
        $unique = [];

        foreach (array_values($rows) as $row) {
            if (! is_array($row) || ! isset($row['id']) || $row['id'] === '') {
                continue;
            }

            $id = (string) $row['id'];
            if (isset($seen[$id])) {
                continue;
            }

            $seen[$id] = true;
            $unique[] = $row;
        }

        return $unique;
    }

    private function id(array $row): string
    {
        return mb_substr((string) $row['id'], 0, 32);
    }

    private function text(array $row, string $key, string $fallback = ''): string
    {
        $value = trim((string) ($row[$key] ?? ''));

        return $value === '' ? $fallback : $value;
    }

    private function nullable(array $row, string $key): ?string
    {
        if (! array_key_exists($key, $row) || $row[$key] === null) {
            return null;
        }

        $value = trim((string) $row[$key]);

        return $value === '' ? null : $value;
    }

    private function enum(mixed $value, array $allowed, string $fallback): string
    {
        $value = (string) $value;

        return in_array($value, $allowed, true) ? $value : $fallback;
    }

    private function money(mixed $value): float
    {
        return round(max(0, (float) $value), 2);
    }

    private function number(mixed $value): int|float
    {
        $number = round((float) $value, 2);

        return fmod($number, 1.0) === 0.0 ? (int) $number : $number;
    }

    private function stringList(mixed $value): ?array
    {
        if (! is_array($value)) {
            return null;
        }

        $items = [];
        foreach ($value as $item) {
            $trimmed = trim((string) $item);
            if ($trimmed !== '' && ! in_array($trimmed, $items, true)) {
                $items[] = $trimmed;
            }
        }

        return $items;
    }

    private function rateCard(mixed $value): ?array
    {
        if (! is_array($value)) {
            return null;
        }

        $card = [];
        foreach (['hotels', 'food', 'transport', 'activities'] as $key) {
            if (isset($value[$key])) {
                $card[$key] = $this->money($value[$key]);
            }
        }

        return $card === [] ? null : $card;
    }

    private function packageExpenseMap(mixed $value): ?array
    {
        if (! is_array($value)) {
            return null;
        }

        $keys = [
            'flights',
            'hotels',
            'food',
            'transport',
            'activities',
            'entryTickets',
            'railCruise',
            'visa',
            'insurance',
            'guide',
            'permits',
            'connectivity',
            'tips',
            'dmcCharges',
            'other',
        ];

        $map = [];
        foreach ($keys as $key) {
            if (array_key_exists($key, $value) && (float) $value[$key] > 0) {
                $map[$key] = $this->money($value[$key]);
            }
        }

        return $map === [] ? null : $map;
    }

    private function packageChargeMap(mixed $value): ?array
    {
        if (! is_array($value)) {
            return null;
        }

        $map = [];
        foreach (['serviceCharge', 'gatewayFee', 'gst', 'tcs', 'discount'] as $key) {
            if (array_key_exists($key, $value) && (float) $value[$key] > 0) {
                $map[$key] = $this->money($value[$key]);
            }
        }

        return $map === [] ? null : $map;
    }

    private function customExpenses(mixed $value): ?array
    {
        if (! is_array($value)) {
            return null;
        }

        $items = [];
        foreach ($value as $index => $entry) {
            if (! is_array($entry)) {
                continue;
            }

            $label = trim((string) ($entry['label'] ?? ''));
            $amount = $this->money($entry['amount'] ?? 0);
            if ($label === '' && $amount <= 0) {
                continue;
            }

            $id = trim((string) ($entry['id'] ?? ''));
            $items[] = [
                'id' => $id !== '' ? mb_substr($id, 0, 32) : 'EXP-'.($index + 1),
                'label' => $label !== '' ? $label : 'Extra Expense',
                'amount' => $amount,
            ];
        }

        return $items === [] ? null : $items;
    }

    private function leadFollowUps(mixed $value): ?array
    {
        if (! is_array($value)) {
            return null;
        }

        $items = [];
        foreach ($value as $index => $entry) {
            if (! is_array($entry)) {
                continue;
            }

            $note = trim((string) ($entry['note'] ?? ''));
            $outcome = trim((string) ($entry['outcome'] ?? ''));
            $channel = trim((string) ($entry['channel'] ?? 'Call'));
            if ($note === '' && $outcome === '') {
                continue;
            }

            $id = trim((string) ($entry['id'] ?? ''));
            $items[] = $this->compact([
                'id' => $id !== '' ? mb_substr($id, 0, 32) : 'FU-'.($index + 1),
                'date' => trim((string) ($entry['date'] ?? '')),
                'channel' => $channel !== '' ? $channel : 'Call',
                'outcome' => $outcome !== '' ? $outcome : 'Connected',
                'note' => $note,
                'nextFollowUp' => $this->nullable($entry, 'nextFollowUp'),
                'nextChannel' => $this->nullable($entry, 'nextChannel'),
                'loggedBy' => $this->nullable($entry, 'loggedBy'),
            ]);
        }

        return $items === [] ? null : $items;
    }

    private function buildSummary(array $snapshot): array
    {
        $bookings = $snapshot['bookings'] ?? [];
        $leads = $snapshot['leads'] ?? [];
        $quotes = $snapshot['quotes'] ?? [];
        $customers = $snapshot['customers'] ?? [];
        $packages = $snapshot['packages'] ?? [];
        $vendors = $snapshot['vendors'] ?? [];
        $groupTrips = $snapshot['groupTrips'] ?? [];

        $totalRevenue = 0.0;
        $collectedRevenue = 0.0;
        foreach ($bookings as $booking) {
            $totalRevenue += (float) ($booking['amount'] ?? 0);
            $collectedRevenue += (float) ($booking['paid'] ?? 0);
        }

        $openLeads = count(array_filter(
            $leads,
            fn (array $lead) => ! in_array($lead['status'] ?? '', ['Won', 'Lost'], true),
        ));

        $pendingQuotes = count(array_filter(
            $quotes,
            fn (array $quote) => in_array($quote['status'] ?? '', ['Draft', 'Sent'], true),
        ));

        return [
            'totalRevenue' => $this->number($totalRevenue),
            'collectedRevenue' => $this->number($collectedRevenue),
            'pendingBalance' => $this->number(max(0, $totalRevenue - $collectedRevenue)),
            'totalBookings' => count($bookings),
            'openLeads' => $openLeads,
            'pendingQuotes' => $pendingQuotes,
            'totalCustomers' => count($customers),
            'totalPackages' => count($packages),
            'totalVendors' => count($vendors),
            'totalGroupTrips' => count($groupTrips),
        ];
    }

    private function buildDestinations(array $packages, array $vendors, array $bookings): array
    {
        $map = [];

        foreach ($packages as $pkg) {
            $country = trim((string) ($pkg['country'] ?? ''));
            if ($country === '') {
                continue;
            }
            $key = strtolower($country);
            $nights = (int) ($pkg['nights'] ?? 0);
            $price = $this->number($pkg['price'] ?? 0);

            if (isset($map[$key])) {
                $map[$key]['packageCount'] += 1;
                $map[$key]['nights'] = $map[$key]['nights'] > 0 ? min($map[$key]['nights'], $nights) : $nights;
                $map[$key]['price'] = $map[$key]['price'] > 0 ? min($map[$key]['price'], $price) : $price;
            } else {
                $map[$key] = [
                    'country' => $country,
                    'city' => $country,
                    'nights' => $nights,
                    'price' => $price,
                    'imageKey' => (string) ($pkg['imageKey'] ?? 'dubai'),
                    'packageCount' => 1,
                    'vendorCount' => 0,
                    'bookingCount' => 0,
                ];
            }
        }

        foreach ($vendors as $vendor) {
            $country = trim((string) ($vendor['country'] ?? ''));
            $city = trim((string) ($vendor['city'] ?? ''));
            if ($country === '' && $city === '') {
                continue;
            }
            $countryKey = strtolower($country);
            $cityKey = strtolower($city);
            $matchKey = isset($map[$countryKey]) ? $countryKey : (isset($map[$cityKey]) ? $cityKey : null);

            if ($matchKey !== null) {
                $map[$matchKey]['vendorCount'] += 1;
                if ($city !== '' && $map[$matchKey]['city'] === $map[$matchKey]['country']) {
                    $map[$matchKey]['city'] = $city;
                }
            } else {
                $label = $country !== '' ? $country : $city;
                $labelKey = strtolower($label);
                $map[$labelKey] = [
                    'country' => $label,
                    'city' => $city !== '' ? $city : $label,
                    'nights' => 0,
                    'price' => $this->number($vendor['rate'] ?? 0),
                    'imageKey' => 'dubai',
                    'packageCount' => 0,
                    'vendorCount' => 1,
                    'bookingCount' => 0,
                ];
            }
        }

        foreach ($bookings as $booking) {
            $rawDest = trim((string) ($booking['destination'] ?? ''));
            $destName = trim(explode(',', $rawDest)[0] ?? $rawDest);
            if ($destName === '') {
                continue;
            }
            $key = strtolower($destName);
            if (isset($map[$key])) {
                $map[$key]['bookingCount'] += 1;
                continue;
            }

            $matchedKey = null;
            foreach ($map as $candidateKey => $entry) {
                if (
                    strtolower($entry['city']) === $key ||
                    strtolower($entry['country']) === $key ||
                    str_contains(strtolower($rawDest), strtolower($entry['country'])) ||
                    str_contains(strtolower($rawDest), strtolower($entry['city']))
                ) {
                    $matchedKey = $candidateKey;
                    break;
                }
            }

            if ($matchedKey !== null) {
                $map[$matchedKey]['bookingCount'] += 1;
            } else {
                $map[$key] = [
                    'country' => $destName,
                    'city' => $destName,
                    'nights' => 0,
                    'price' => $this->number($booking['amount'] ?? 0),
                    'imageKey' => 'dubai',
                    'packageCount' => 0,
                    'vendorCount' => 0,
                    'bookingCount' => 1,
                ];
            }
        }

        return array_values($map);
    }

    private function compact(array $row): array
    {
        return array_filter(
            $row,
            fn ($value) => $value !== null,
        );
    }
}
