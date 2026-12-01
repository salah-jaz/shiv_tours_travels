<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('leads', function (Blueprint $table) {
            $table->string('whatsapp')->nullable()->after('phone');
            $table->string('city', 120)->nullable()->after('whatsapp');
            $table->string('company', 160)->nullable()->after('city');
            $table->string('departure_city', 120)->nullable()->after('destination');
            $table->string('trip_type', 40)->nullable()->after('departure_city');
            $table->string('travel_date', 64)->nullable()->after('trip_type');
            $table->string('return_date', 64)->nullable()->after('travel_date');
            $table->unsignedSmallInteger('nights')->nullable()->after('return_date');
            $table->unsignedSmallInteger('adults')->nullable()->after('travellers');
            $table->unsignedSmallInteger('children')->nullable()->after('adults');
            $table->unsignedSmallInteger('infants')->nullable()->after('children');
            $table->string('hotel_category', 64)->nullable()->after('infants');
            $table->string('meal_plan', 64)->nullable()->after('hotel_category');
            $table->string('package_id', 32)->nullable()->after('meal_plan');
            $table->string('visa_required', 32)->nullable()->after('package_id');
            $table->string('flight_required', 32)->nullable()->after('visa_required');
            $table->string('budget_type', 32)->nullable()->after('budget');
            $table->string('priority', 16)->nullable()->after('source');
            $table->string('assigned_to', 120)->nullable()->after('priority');
            $table->string('follow_up_time', 32)->nullable()->after('follow_up');
            $table->string('follow_up_type', 40)->nullable()->after('follow_up_time');
            $table->string('lost_reason')->nullable()->after('status');
            $table->json('follow_ups')->nullable()->after('notes');
        });

        Schema::table('customers', function (Blueprint $table) {
            $table->json('required_docs')->nullable()->after('lead_id');
        });
    }

    public function down(): void
    {
        Schema::table('customers', function (Blueprint $table) {
            $table->dropColumn(['required_docs']);
        });

        Schema::table('leads', function (Blueprint $table) {
            $table->dropColumn([
                'whatsapp',
                'city',
                'company',
                'departure_city',
                'trip_type',
                'travel_date',
                'return_date',
                'nights',
                'adults',
                'children',
                'infants',
                'hotel_category',
                'meal_plan',
                'package_id',
                'visa_required',
                'flight_required',
                'budget_type',
                'priority',
                'assigned_to',
                'follow_up_time',
                'follow_up_type',
                'lost_reason',
                'follow_ups',
            ]);
        });
    }
};
