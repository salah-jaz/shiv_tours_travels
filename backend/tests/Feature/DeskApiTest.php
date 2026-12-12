<?php

namespace Tests\Feature;

use Database\Seeders\DeskSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class DeskApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_get_desk_returns_seeded_snapshot(): void
    {
        $this->seed(DeskSeeder::class);

        $response = $this->getJson('/api/desk');

        $response->assertOk()
            ->assertJsonStructure([
                'packages',
                'vendors',
                'customers',
                'leads',
                'quotes',
                'bookings',
                'payments',
                'accounts',
                'accountTransactions',
            ])
            ->assertJsonCount(6, 'packages')
            ->assertJsonCount(5, 'vendors')
            ->assertJsonCount(6, 'customers')
            ->assertJsonCount(6, 'leads')
            ->assertJsonCount(3, 'quotes')
            ->assertJsonCount(6, 'bookings')
            ->assertJsonCount(6, 'payments')
            ->assertJsonCount(1, 'accounts')
            ->assertJsonCount(0, 'accountTransactions');
    }

    public function test_put_desk_replaces_and_persists_snapshot(): void
    {
        $this->seed(DeskSeeder::class);

        $payload = $this->getJson('/api/desk')->json();

        $payload['leads'][] = [
            'id' => 'LD-999',
            'name' => 'Test Traveller',
            'email' => 'traveller@example.com',
            'phone' => '+91 90000 00001',
            'destination' => 'Japan',
            'budget' => 310000,
            'travellers' => 2,
            'source' => 'Website',
            'status' => 'New',
            'notes' => 'API persistence test',
            'createdAt' => '01 Dec 2026',
            'followUp' => '03 Dec 2026',
        ];

        $payload['payments'][] = [
            'id' => 'PY-9001',
            'bookingId' => 'SH-2404',
            'accountId' => 'AC-CASH',
            'transactionId' => 'TX-9001',
            'amount' => 25000,
            'method' => 'UPI',
            'paidAt' => '01 Dec 2026',
            'note' => 'Advance deposit',
        ];

        $payload['accountTransactions'][] = [
            'id' => 'TX-9001',
            'accountId' => 'AC-CASH',
            'paymentId' => 'PY-9001',
            'direction' => 'in',
            'amount' => 25000,
            'note' => 'SH-2404 · Kabir Nair · Advance deposit',
            'kind' => 'entry',
            'createdAt' => '01 Dec 2026',
        ];

        $updateResponse = $this->putJson('/api/desk', $payload);

        $updateResponse->assertOk()
            ->assertJsonCount(7, 'leads')
            ->assertJsonCount(7, 'payments')
            ->assertJsonCount(1, 'accountTransactions');

        $this->assertDatabaseHas('leads', [
            'id' => 'LD-999',
            'name' => 'Test Traveller',
            'destination' => 'Japan',
        ]);

        $this->assertDatabaseHas('payments', [
            'id' => 'PY-9001',
            'booking_id' => 'SH-2404',
            'account_id' => 'AC-CASH',
            'transaction_id' => 'TX-9001',
            'amount' => 25000,
        ]);

        $this->assertDatabaseHas('account_transactions', [
            'id' => 'TX-9001',
            'account_id' => 'AC-CASH',
            'payment_id' => 'PY-9001',
            'amount' => 25000,
        ]);
    }

    public function test_put_desk_validates_required_arrays(): void
    {
        $response = $this->putJson('/api/desk', [
            'packages' => [],
        ]);

        $response->assertUnprocessable()
            ->assertJsonValidationErrors([
                'vendors',
                'customers',
                'leads',
                'quotes',
                'bookings',
                'payments',
                'accounts',
                'accountTransactions',
            ]);
    }

    public function test_persists_customer_members_documents_and_booking_links(): void
    {
        $this->seed(DeskSeeder::class);

        $payload = $this->getJson('/api/desk')->json();

        $aarav = collect($payload['customers'])->firstWhere('id', 'CU-109');
        $this->assertNotNull($aarav);
        $this->assertCount(2, $aarav['members']);

        $payload['customers'][] = [
            'id' => 'CU-888',
            'name' => 'Karthik Subramanian',
            'initials' => 'KS',
            'email' => 'karthik@example.com',
            'phone' => '+91 98400 11223',
            'dob' => '1990-07-12',
            'nationality' => 'Indian',
            'city' => 'Chennai',
            'address' => 'Anna Nagar, Chennai',
            'emergencyContact' => '+91 98400 99887',
            'trips' => 1,
            'spent' => 190000,
            'nextTrip' => 'Dubai · 14 Mar',
            'members' => [
                [
                    'id' => 'MEM-8881',
                    'name' => 'Karthik Subramanian',
                    'relation' => 'Self',
                    'dob' => '1990-07-12',
                    'gender' => 'Male',
                    'nationality' => 'Indian',
                    'passportNumber' => 'P9912345',
                    'passportExpiry' => '2032-01-10',
                    'aadharNumber' => '1234 5678 9012',
                    'documents' => [
                        [
                            'id' => 'DOC-8881',
                            'type' => 'Passport',
                            'label' => 'Passport Scan',
                            'number' => 'P9912345',
                            'expiryDate' => '2032-01-10',
                            'fileName' => 'karthik-passport.pdf',
                            'mimeType' => 'application/pdf',
                            'fileUrl' => '/api/documents/file/sample.pdf',
                            'uploadedAt' => '01 Dec 2026',
                        ],
                    ],
                ],
                [
                    'id' => 'MEM-8882',
                    'name' => 'Divya Karthik',
                    'relation' => 'Spouse',
                    'dob' => '1992-03-04',
                    'gender' => 'Female',
                    'nationality' => 'Indian',
                    'passportNumber' => 'P9912346',
                    'passportExpiry' => '2032-01-10',
                    'aadharNumber' => '9876 5432 1098',
                    'documents' => [
                        [
                            'id' => 'DOC-8882',
                            'type' => 'Aadhar',
                            'label' => 'Aadhar Card',
                            'number' => '9876 5432 1098',
                            'uploadedAt' => '01 Dec 2026',
                        ],
                    ],
                ],
            ],
        ];

        $payload['bookings'][] = [
            'id' => 'SH-8881',
            'customer' => 'Karthik Subramanian',
            'initials' => 'KS',
            'destination' => 'Dubai',
            'travelDate' => '14 Mar 2027',
            'travellers' => 2,
            'amount' => 190000,
            'paid' => 50000,
            'status' => 'Partially paid',
            'customerId' => 'CU-888',
            'memberIds' => ['MEM-8881', 'MEM-8882'],
            'requiredDocs' => ['Passport', 'Aadhar', 'Photo'],
        ];

        $updateResponse = $this->putJson('/api/desk', $payload);
        $updateResponse->assertOk();

        $savedCustomer = collect($updateResponse->json('customers'))->firstWhere('id', 'CU-888');
        $this->assertNotNull($savedCustomer);
        $this->assertSame('Chennai', $savedCustomer['city']);
        $this->assertCount(2, $savedCustomer['members']);
        $this->assertSame('P9912345', $savedCustomer['members'][0]['passportNumber']);
        $this->assertCount(1, $savedCustomer['members'][0]['documents']);
        $this->assertSame('Aadhar', $savedCustomer['members'][1]['documents'][0]['type']);

        $savedBooking = collect($updateResponse->json('bookings'))->firstWhere('id', 'SH-8881');
        $this->assertNotNull($savedBooking);
        $this->assertSame(['MEM-8881', 'MEM-8882'], $savedBooking['memberIds']);
        $this->assertSame(['Passport', 'Aadhar', 'Photo'], $savedBooking['requiredDocs']);

        $this->assertDatabaseHas('customer_members', [
            'id' => 'MEM-8881',
            'customer_id' => 'CU-888',
            'passport_number' => 'P9912345',
        ]);
        $this->assertDatabaseHas('member_documents', [
            'id' => 'DOC-8881',
            'member_id' => 'MEM-8881',
            'type' => 'Passport',
        ]);
    }

    public function test_uploads_and_serves_member_document_file(): void
    {
        Storage::fake('local');

        $file = UploadedFile::fake()->create('passport-scan.pdf', 120, 'application/pdf');
        $uploadResponse = $this->post('/api/documents/upload', [
            'file' => $file,
        ], ['Accept' => 'application/json']);

        $uploadResponse->assertCreated()
            ->assertJsonStructure(['fileName', 'mimeType', 'fileUrl']);

        $fileUrl = $uploadResponse->json('fileUrl');
        $this->assertStringStartsWith('/api/documents/file/', $fileUrl);

        $fetchResponse = $this->get($fileUrl);
        $fetchResponse->assertOk();
    }

    public function test_ensures_default_cash_account_when_missing_in_db_or_put_payload(): void
    {
        $payload = [
            'packages' => [],
            'vendors' => [],
            'customers' => [],
            'leads' => [],
            'quotes' => [],
            'bookings' => [],
            'payments' => [],
            'accounts' => [
                [
                    'id' => 'AC-2082',
                    'name' => 'IRFANU',
                    'type' => 'Bank',
                    'bankName' => 'HDFC',
                    'accountNumber' => '436456776775',
                    'balance' => 2500,
                    'createdAt' => '01 Dec 2026',
                ],
            ],
            'accountTransactions' => [],
        ];

        $putResponse = $this->putJson('/api/desk', $payload);
        $putResponse->assertOk()
            ->assertJsonCount(2, 'accounts')
            ->assertJsonPath('accounts.0.id', 'AC-CASH')
            ->assertJsonPath('accounts.0.name', 'Cash')
            ->assertJsonPath('accounts.0.type', 'Cash')
            ->assertJsonPath('accounts.1.id', 'AC-2082');

        // Even if Cash row is removed directly in DB, GET /api/desk restores it
        \App\Models\Account::query()->where('type', 'Cash')->delete();
        $getResponse = $this->getJson('/api/desk');
        $getResponse->assertOk()
            ->assertJsonCount(2, 'accounts')
            ->assertJsonPath('accounts.0.id', 'AC-CASH')
            ->assertJsonPath('accounts.0.type', 'Cash');
    }

    public function test_persists_package_details_expenses_and_charges(): void
    {
        $payload = [
            'packages' => [
                [
                    'id' => 'PK-777',
                    'country' => 'Singapore',
                    'title' => 'Singapore Full Circuit',
                    'category' => 'Family',
                    'departureCity' => 'Chennai',
                    'hotelCategory' => '4-Star',
                    'mealPlan' => 'MAP (Breakfast + Dinner)',
                    'pricingBasis' => 'Per Person',
                    'minPax' => 2,
                    'nights' => 4,
                    'days' => 5,
                    'price' => 78000,
                    'bookings' => 0,
                    'status' => 'Published',
                    'imageKey' => 'singapore',
                    'inclusions' => ['Flights', '4-Star Hotel', 'Universal Studios'],
                    'exclusions' => ['Personal shopping'],
                    'expenses' => [
                        'flights' => 24000,
                        'hotels' => 18000,
                        'food' => 6000,
                        'transport' => 4500,
                        'activities' => 5000,
                        'entryTickets' => 6500,
                        'visa' => 3200,
                        'insurance' => 800,
                    ],
                    'charges' => [
                        'serviceCharge' => 5000,
                        'gatewayFee' => 1200,
                        'gst' => 3600,
                        'tcs' => 0,
                        'discount' => 1000,
                    ],
                    'customExpenses' => [
                        [
                            'id' => 'EXP-1',
                            'label' => 'Sentosa Cable Car',
                            'amount' => 1200,
                        ],
                    ],
                    'costTotal' => 74000,
                    'notes' => '50% advance at confirmation',
                ],
            ],
            'vendors' => [],
            'customers' => [],
            'leads' => [],
            'quotes' => [],
            'bookings' => [],
            'payments' => [],
            'accounts' => [],
            'accountTransactions' => [],
        ];

        $putResponse = $this->putJson('/api/desk', $payload);
        $putResponse->assertOk()
            ->assertJsonPath('packages.0.id', 'PK-777')
            ->assertJsonPath('packages.0.category', 'Family')
            ->assertJsonPath('packages.0.departureCity', 'Chennai')
            ->assertJsonPath('packages.0.expenses.flights', 24000)
            ->assertJsonPath('packages.0.expenses.visa', 3200)
            ->assertJsonPath('packages.0.charges.serviceCharge', 5000)
            ->assertJsonPath('packages.0.charges.gst', 3600)
            ->assertJsonPath('packages.0.customExpenses.0.label', 'Sentosa Cable Car')
            ->assertJsonPath('packages.0.costTotal', 74000);

        $getResponse = $this->getJson('/api/desk');
        $getResponse->assertOk()
            ->assertJsonPath('packages.0.exclusions.0', 'Personal shopping')
            ->assertJsonPath('packages.0.notes', '50% advance at confirmation');
    }

    public function test_persists_advanced_lead_fields_follow_ups_and_customer_required_docs(): void
    {
        $payload = [
            'packages' => [],
            'vendors' => [],
            'customers' => [
                [
                    'id' => 'CU-500',
                    'name' => 'Irfan Khan',
                    'initials' => 'IK',
                    'email' => 'irfan@example.com',
                    'phone' => '+91 98400 12345',
                    'trips' => 0,
                    'spent' => 0,
                    'nextTrip' => '—',
                    'requiredDocs' => ['Passport', 'Aadhar', 'Photo', 'Visa'],
                    'members' => [],
                ],
            ],
            'leads' => [
                [
                    'id' => 'LD-888',
                    'name' => 'Farhan Ali',
                    'email' => 'farhan@example.com',
                    'phone' => '+91 99000 11223',
                    'whatsapp' => '+91 99000 11223',
                    'city' => 'Chennai',
                    'company' => 'Crescent Tech',
                    'destination' => 'Switzerland',
                    'departureCity' => 'Chennai (MAA)',
                    'tripType' => 'Family',
                    'travelDate' => '15 May 2027',
                    'returnDate' => '22 May 2027',
                    'nights' => 7,
                    'budget' => 640000,
                    'budgetType' => 'Total Trip',
                    'travellers' => 4,
                    'adults' => 2,
                    'children' => 2,
                    'infants' => 0,
                    'hotelCategory' => '4-Star',
                    'mealPlan' => 'MAP (Breakfast + Dinner)',
                    'visaRequired' => 'Yes',
                    'flightRequired' => 'Included',
                    'source' => 'Google Ads',
                    'priority' => 'Hot',
                    'assignedTo' => 'Irfan',
                    'status' => 'Contacted',
                    'notes' => 'Needs connecting rooms',
                    'followUps' => [
                        [
                            'id' => 'FU-8881',
                            'date' => '01 Dec 2026 · 06:00 PM',
                            'channel' => 'WhatsApp',
                            'outcome' => 'Interested',
                            'note' => 'Shared Swiss rail options',
                            'nextFollowUp' => '03 Dec 2026',
                            'nextChannel' => 'Call',
                            'loggedBy' => 'Irfan',
                        ],
                    ],
                    'createdAt' => '01 Dec 2026',
                    'followUp' => '03 Dec 2026',
                    'followUpTime' => '11:30',
                    'followUpType' => 'Call',
                ],
            ],
            'quotes' => [],
            'bookings' => [],
            'payments' => [],
            'accounts' => [],
            'accountTransactions' => [],
        ];

        $putResponse = $this->putJson('/api/desk', $payload);
        $putResponse->assertOk()
            ->assertJsonPath('customers.0.requiredDocs.3', 'Visa')
            ->assertJsonPath('leads.0.city', 'Chennai')
            ->assertJsonPath('leads.0.priority', 'Hot')
            ->assertJsonPath('leads.0.adults', 2)
            ->assertJsonPath('leads.0.children', 2)
            ->assertJsonPath('leads.0.followUps.0.channel', 'WhatsApp')
            ->assertJsonPath('leads.0.followUps.0.outcome', 'Interested');

        $getResponse = $this->getJson('/api/desk');
        $getResponse->assertOk()
            ->assertJsonPath('leads.0.source', 'Google Ads')
            ->assertJsonPath('leads.0.followUpType', 'Call')
            ->assertJsonPath('customers.0.requiredDocs.3', 'Visa');
    }

    public function test_persists_group_trips_members_and_booking_links(): void
    {
        $payload = [
            'packages' => [],
            'vendors' => [],
            'customers' => [],
            'leads' => [],
            'quotes' => [],
            'bookings' => [
                [
                    'id' => 'SH-7701',
                    'customer' => 'Karthik Subramanian',
                    'initials' => 'KS',
                    'destination' => 'Dubai',
                    'travelDate' => '27 Dec 2026',
                    'travellers' => 1,
                    'amount' => 68500,
                    'paid' => 15000,
                    'status' => 'Partially paid',
                    'groupTripId' => 'GT-701',
                ],
            ],
            'payments' => [],
            'accounts' => [],
            'accountTransactions' => [],
            'groupTrips' => [
                [
                    'id' => 'GT-701',
                    'title' => 'Dubai Strangers Trip — Dec 27',
                    'destination' => 'Dubai',
                    'departureCity' => 'Chennai',
                    'departureDate' => '2026-12-27',
                    'returnDate' => '2026-12-31',
                    'nights' => 4,
                    'days' => 5,
                    'totalSeats' => 50,
                    'minSeats' => 15,
                    'pricePerPerson' => 68500,
                    'tokenAmount' => 15000,
                    'captainName' => 'Irfan',
                    'status' => 'Announced',
                    'highlights' => ['Desert Safari', 'Burj Khalifa'],
                    'imageKey' => 'dubai',
                    'createdAt' => '02 Dec 2026',
                    'members' => [
                        [
                            'id' => 'GM-7001',
                            'name' => 'Karthik Subramanian',
                            'phone' => '+91 98401 11223',
                            'city' => 'Chennai',
                            'gender' => 'Male',
                            'age' => 27,
                            'seats' => 1,
                            'roomPreference' => 'Twin Sharing',
                            'totalAmount' => 68500,
                            'paidAmount' => 15000,
                            'status' => 'Advance Paid',
                            'joinedAt' => '02 Dec 2026',
                            'bookingId' => 'SH-7701',
                        ],
                    ],
                ],
            ],
        ];

        $putResponse = $this->putJson('/api/desk', $payload);
        $putResponse->assertOk()
            ->assertJsonCount(1, 'groupTrips')
            ->assertJsonPath('groupTrips.0.title', 'Dubai Strangers Trip — Dec 27')
            ->assertJsonPath('groupTrips.0.totalSeats', 50)
            ->assertJsonPath('groupTrips.0.members.0.name', 'Karthik Subramanian')
            ->assertJsonPath('groupTrips.0.members.0.bookingId', 'SH-7701')
            ->assertJsonPath('bookings.0.groupTripId', 'GT-701');

        $this->assertDatabaseHas('group_trips', [
            'id' => 'GT-701',
            'destination' => 'Dubai',
            'total_seats' => 50,
        ]);

        $this->assertDatabaseHas('group_trip_members', [
            'id' => 'GM-7001',
            'group_trip_id' => 'GT-701',
            'booking_id' => 'SH-7701',
        ]);

        $getResponse = $this->getJson('/api/desk');
        $getResponse->assertOk()
            ->assertJsonPath('groupTrips.0.members.0.roomPreference', 'Twin Sharing')
            ->assertJsonPath('bookings.0.groupTripId', 'GT-701');
    }

    public function test_module_api_urls_return_and_update_each_module(): void
    {
        $this->seed(DeskSeeder::class);

        $modules = [
            'overview' => ['summary', 'bookings', 'leads'],
            'bookings' => ['module', 'count', 'bookings'],
            'group-trips' => ['module', 'count', 'groupTrips'],
            'leads' => ['module', 'count', 'leads'],
            'customers' => ['module', 'count', 'customers'],
            'trip-builder' => ['module', 'packages', 'vendors', 'leads', 'quotes'],
            'quotes' => ['module', 'count', 'quotes'],
            'packages' => ['module', 'count', 'packages'],
            'destinations' => ['module', 'count', 'destinations'],
            'vendors' => ['module', 'count', 'vendors'],
            'finance' => ['module', 'accounts', 'accountTransactions', 'payments'],
            'transactions' => ['module', 'count', 'accounts', 'accountTransactions'],
            'expenses' => ['module', 'count', 'expenses'],
            'income' => ['module', 'count', 'incomes'],
            'reports' => ['module', 'summary', 'bookings', 'packages'],
        ];

        foreach ($modules as $slug => $keys) {
            $response = $this->getJson("/api/{$slug}");
            $response->assertOk()
                ->assertJsonPath('module', $slug)
                ->assertJsonStructure($keys);

            $deskResponse = $this->getJson("/api/{$slug}?include=desk");
            $deskResponse->assertOk()
                ->assertJsonPath('module', $slug)
                ->assertJsonStructure([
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
                ]);
        }

        // Alias /api/strangers-trips normalizes to group-trips
        $this->getJson('/api/strangers-trips')
            ->assertOk()
            ->assertJsonPath('module', 'group-trips');

        // Partial PUT /api/leads updates leads while preserving other modules
        $leads = $this->getJson('/api/leads')->json('leads');
        $leads[] = [
            'id' => 'LD-998',
            'name' => 'Module API Lead',
            'email' => 'module@example.com',
            'phone' => '+91 91111 22222',
            'destination' => 'Switzerland',
            'budget' => 250000,
            'travellers' => 2,
            'source' => 'Website',
            'status' => 'New',
            'notes' => 'Saved via /api/leads',
            'createdAt' => '02 Dec 2026',
            'followUp' => '04 Dec 2026',
        ];

        $this->putJson('/api/leads', ['leads' => $leads])
            ->assertOk()
            ->assertJsonPath('module', 'leads')
            ->assertJsonCount(7, 'leads');

        $this->assertDatabaseHas('leads', ['id' => 'LD-998', 'name' => 'Module API Lead']);
        $this->assertDatabaseCount('bookings', 6);

        // Invalid empty PUT returns 422
        $this->putJson('/api/leads', [])->assertStatus(422);
    }

    public function test_persists_vendor_rate_options_and_distinct_adult_child_rates(): void
    {
        $payload = [
            'packages' => [],
            'vendors' => [
                [
                    'id' => 'VD-774',
                    'name' => 'jainul',
                    'company' => 'geartaxwell',
                    'city' => 'srilanka',
                    'country' => 'Sri Lanka',
                    'services' => ['Hotels', 'Transfers'],
                    'currency' => 'LKR',
                    'rate' => 250000,
                    'adultRate' => 250000,
                    'childRate' => 150000,
                    'sameChildRate' => true, // intentionally mismatched to verify backend normalizes to false
                    'rateOptions' => [
                        [
                            'id' => 'OPT-STD',
                            'packageName' => 'Standard',
                            'adultRate' => 250000,
                            'childRate' => 150000,
                            'sameChildRate' => true,
                        ],
                        [
                            'id' => 'OPT-PREM',
                            'packageName' => 'Premium',
                            'adultRate' => 350000,
                            'childRate' => 250000,
                            'sameChildRate' => false,
                        ],
                    ],
                    'terms' => 'Net 14 days',
                    'pending' => 0,
                    'rating' => 'New',
                ],
            ],
            'customers' => [],
            'leads' => [],
            'quotes' => [],
            'bookings' => [],
            'payments' => [],
            'accounts' => [],
            'accountTransactions' => [],
        ];

        $this->putJson('/api/vendors?include=desk', $payload)
            ->assertOk()
            ->assertJsonPath('vendors.0.sameChildRate', false)
            ->assertJsonCount(2, 'vendors.0.rateOptions')
            ->assertJsonPath('vendors.0.rateOptions.0.packageName', 'Standard')
            ->assertJsonPath('vendors.0.rateOptions.0.sameChildRate', false)
            ->assertJsonPath('vendors.0.rateOptions.1.packageName', 'Premium')
            ->assertJsonPath('vendors.0.rateOptions.1.adultRate', 350000)
            ->assertJsonPath('vendors.0.rateOptions.1.childRate', 250000);

        $this->getJson('/api/packages?include=desk')
            ->assertOk()
            ->assertJsonCount(2, 'vendors.0.rateOptions')
            ->assertJsonPath('vendors.0.sameChildRate', false)
            ->assertJsonPath('vendors.0.rateOptions.1.packageName', 'Premium');
    }

    public function test_persists_expenses_incomes_and_linked_transactions(): void
    {
        $this->seed(DeskSeeder::class);

        $expensePayload = [
            'expenses' => [
                [
                    'id' => 'EX-1001',
                    'title' => 'Office Broadband Bill',
                    'category' => 'Office & Operations',
                    'amount' => 2500,
                    'date' => '10 Dec 2026',
                    'status' => 'Paid',
                    'paymentMethod' => 'UPI',
                    'accountId' => 'AC-CASH',
                    'reference' => 'INV-900',
                    'notes' => 'Monthly internet',
                    'transactionId' => 'TX-EX-1001',
                    'createdAt' => '10 Dec 2026',
                ],
            ],
            'accountTransactions' => [
                [
                    'id' => 'TX-EX-1001',
                    'accountId' => 'AC-CASH',
                    'expenseId' => 'EX-1001',
                    'direction' => 'out',
                    'amount' => 2500,
                    'note' => 'Office Broadband Bill · Office & Operations',
                    'kind' => 'entry',
                    'category' => 'Office & Operations',
                    'createdAt' => '10 Dec 2026',
                ],
            ],
        ];

        $this->putJson('/api/expenses?include=desk', $expensePayload)
            ->assertOk()
            ->assertJsonCount(1, 'expenses')
            ->assertJsonPath('expenses.0.id', 'EX-1001')
            ->assertJsonPath('expenses.0.transactionId', 'TX-EX-1001')
            ->assertJsonPath('accountTransactions.0.expenseId', 'EX-1001');

        $incomePayload = [
            'incomes' => [
                [
                    'id' => 'IN-1001',
                    'title' => 'Dubai DMC Commission',
                    'category' => 'Vendor Commission',
                    'amount' => 15000,
                    'date' => '10 Dec 2026',
                    'status' => 'Received',
                    'paymentMethod' => 'Bank transfer',
                    'accountId' => 'AC-CASH',
                    'vendorId' => 'VD-1',
                    'vendorName' => 'Skyline Arabia',
                    'transactionId' => 'TX-IN-1001',
                    'createdAt' => '10 Dec 2026',
                ],
            ],
            'accountTransactions' => [
                $expensePayload['accountTransactions'][0],
                [
                    'id' => 'TX-IN-1001',
                    'accountId' => 'AC-CASH',
                    'incomeId' => 'IN-1001',
                    'direction' => 'in',
                    'amount' => 15000,
                    'note' => 'Dubai DMC Commission · Vendor Commission · Skyline Arabia',
                    'kind' => 'entry',
                    'category' => 'Vendor Commission',
                    'createdAt' => '10 Dec 2026',
                ],
            ],
        ];

        $this->putJson('/api/income?include=desk', $incomePayload)
            ->assertOk()
            ->assertJsonCount(1, 'incomes')
            ->assertJsonPath('incomes.0.id', 'IN-1001')
            ->assertJsonPath('incomes.0.transactionId', 'TX-IN-1001')
            ->assertJsonCount(2, 'accountTransactions');

        $this->assertDatabaseHas('expenses', [
            'id' => 'EX-1001',
            'title' => 'Office Broadband Bill',
            'amount' => 2500,
            'transaction_id' => 'TX-EX-1001',
        ]);

        $this->assertDatabaseHas('incomes', [
            'id' => 'IN-1001',
            'title' => 'Dubai DMC Commission',
            'amount' => 15000,
            'transaction_id' => 'TX-IN-1001',
        ]);

        $this->assertDatabaseHas('account_transactions', [
            'id' => 'TX-IN-1001',
            'income_id' => 'IN-1001',
            'category' => 'Vendor Commission',
        ]);

        // Full desk GET still returns both collections
        $this->getJson('/api/desk')
            ->assertOk()
            ->assertJsonCount(1, 'expenses')
            ->assertJsonCount(1, 'incomes')
            ->assertJsonPath('expenses.0.title', 'Office Broadband Bill')
            ->assertJsonPath('incomes.0.title', 'Dubai DMC Commission');

        // Booking-linked income persists paymentId and incomeId across module saves
        $linkedIncomePayload = [
            'payments' => [
                [
                    'id' => 'PY-5001',
                    'bookingId' => 'SH-1001',
                    'accountId' => 'AC-CASH',
                    'transactionId' => 'TX-IN-1001',
                    'incomeId' => 'IN-1001',
                    'amount' => 15000,
                    'method' => 'Bank transfer',
                    'paidAt' => '10 Dec 2026',
                    'note' => 'Dubai DMC Commission',
                ],
            ],
            'incomes' => [
                [
                    ...$incomePayload['incomes'][0],
                    'bookingId' => 'SH-1001',
                    'paymentId' => 'PY-5001',
                ],
            ],
        ];

        $this->putJson('/api/income?include=desk', $linkedIncomePayload)
            ->assertOk()
            ->assertJsonPath('incomes.0.paymentId', 'PY-5001')
            ->assertJsonPath('payments.0.incomeId', 'IN-1001');

        $this->getJson('/api/desk')
            ->assertOk()
            ->assertJsonPath('incomes.0.paymentId', 'PY-5001')
            ->assertJsonPath('payments.0.incomeId', 'IN-1001');
    }
}
