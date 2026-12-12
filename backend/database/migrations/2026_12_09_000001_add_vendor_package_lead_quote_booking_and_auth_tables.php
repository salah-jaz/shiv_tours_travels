<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('vendors', function (Blueprint $table) {
            $table->decimal('adult_rate', 14, 2)->nullable()->after('rate');
            $table->decimal('child_rate', 14, 2)->nullable()->after('adult_rate');
            $table->boolean('same_child_rate')->default(false)->after('child_rate');
            $table->json('custom_rate_card')->nullable()->after('rate_card');
        });

        Schema::table('leads', function (Blueprint $table) {
            $table->string('group_trip_id', 32)->nullable()->after('package_id');
            $table->string('assigned_user_id', 32)->nullable()->after('assigned_to');
            $table->string('created_by_user_id', 32)->nullable()->after('assigned_user_id');
            $table->json('vendor_selection')->nullable()->after('customer_id');
        });

        Schema::table('travel_packages', function (Blueprint $table) {
            $table->json('itinerary')->nullable()->after('notes');
            $table->json('vendor_selection')->nullable()->after('itinerary');
        });

        Schema::table('quotes', function (Blueprint $table) {
            $table->string('booked_date', 64)->nullable()->after('travel_date');
            $table->string('return_date', 64)->nullable()->after('booked_date');
            $table->unsignedSmallInteger('days')->nullable()->after('return_date');
            $table->unsignedSmallInteger('nights')->nullable()->after('days');
            $table->string('package_id', 32)->nullable()->after('booking_id');
            $table->string('quote_kind', 32)->nullable()->after('package_id');
            $table->string('vendor_id', 32)->nullable()->after('quote_kind');
            $table->unsignedSmallInteger('adults')->nullable()->after('travellers');
            $table->unsignedSmallInteger('children')->nullable()->after('adults');
            $table->json('vendor_pricing')->nullable()->after('vendor_id');
            $table->decimal('service_charge', 14, 2)->nullable()->after('vendor_pricing');
            $table->json('charges')->nullable()->after('service_charge');
            $table->json('expense_breakdown')->nullable()->after('charges');
            $table->json('itinerary')->nullable()->after('expense_breakdown');
            $table->string('group_trip_id', 32)->nullable()->after('itinerary');
            $table->string('room_preference', 40)->nullable()->after('group_trip_id');
            $table->decimal('price_per_person', 14, 2)->nullable()->after('room_preference');
            $table->decimal('token_amount', 14, 2)->nullable()->after('price_per_person');
            $table->string('created_by_user_id', 32)->nullable()->after('token_amount');
        });

        Schema::table('bookings', function (Blueprint $table) {
            $table->string('booked_date', 64)->nullable()->after('travel_date');
            $table->string('return_date', 64)->nullable()->after('booked_date');
            $table->unsignedSmallInteger('days')->nullable()->after('return_date');
            $table->unsignedSmallInteger('nights')->nullable()->after('days');
            $table->string('vendor_id', 32)->nullable()->after('customer_id');
            $table->unsignedSmallInteger('adults')->nullable()->after('travellers');
            $table->unsignedSmallInteger('children')->nullable()->after('adults');
            $table->json('vendor_pricing')->nullable()->after('vendor_id');
            $table->json('charges')->nullable()->after('vendor_pricing');
            $table->string('created_by_user_id', 32)->nullable()->after('closed_at');
        });

        Schema::table('customer_members', function (Blueprint $table) {
            $table->string('passenger_type', 24)->nullable()->after('relation');
        });

        Schema::create('desk_users', function (Blueprint $table) {
            $table->string('id', 32)->primary();
            $table->unsignedInteger('position')->default(0);
            $table->string('name');
            $table->string('username')->unique();
            $table->string('email')->unique();
            $table->string('phone')->nullable();
            $table->string('designation')->nullable();
            $table->string('role', 16)->default('user');
            $table->string('password');
            $table->string('status', 16)->default('Active');
            $table->json('allowed_modules');
            $table->string('created_label', 64);
            $table->timestamps();
        });

        Schema::create('desk_sessions', function (Blueprint $table) {
            $table->string('id', 64)->primary();
            $table->string('user_id', 32);
            $table->string('impersonated_by_user_id', 32)->nullable();
            $table->string('signed_in_at', 64);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('desk_sessions');
        Schema::dropIfExists('desk_users');

        Schema::table('customer_members', function (Blueprint $table) {
            $table->dropColumn(['passenger_type']);
        });

        Schema::table('bookings', function (Blueprint $table) {
            $table->dropColumn([
                'booked_date',
                'return_date',
                'days',
                'nights',
                'vendor_id',
                'adults',
                'children',
                'vendor_pricing',
                'charges',
                'created_by_user_id',
            ]);
        });

        Schema::table('quotes', function (Blueprint $table) {
            $table->dropColumn([
                'booked_date',
                'return_date',
                'days',
                'nights',
                'package_id',
                'quote_kind',
                'vendor_id',
                'adults',
                'children',
                'vendor_pricing',
                'service_charge',
                'charges',
                'expense_breakdown',
                'itinerary',
                'group_trip_id',
                'room_preference',
                'price_per_person',
                'token_amount',
                'created_by_user_id',
            ]);
        });

        Schema::table('travel_packages', function (Blueprint $table) {
            $table->dropColumn(['itinerary', 'vendor_selection']);
        });

        Schema::table('leads', function (Blueprint $table) {
            $table->dropColumn([
                'group_trip_id',
                'assigned_user_id',
                'created_by_user_id',
                'vendor_selection',
            ]);
        });

        Schema::table('vendors', function (Blueprint $table) {
            $table->dropColumn([
                'adult_rate',
                'child_rate',
                'same_child_rate',
                'custom_rate_card',
            ]);
        });
    }
};
