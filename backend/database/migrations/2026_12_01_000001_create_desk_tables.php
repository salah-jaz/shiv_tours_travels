<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('travel_packages', function (Blueprint $table) {
            $table->string('id', 32)->primary();
            $table->unsignedInteger('position')->default(0);
            $table->string('country');
            $table->string('title');
            $table->unsignedSmallInteger('nights');
            $table->unsignedSmallInteger('days');
            $table->decimal('price', 14, 2)->default(0);
            $table->unsignedInteger('bookings')->default(0);
            $table->string('status', 32);
            $table->string('image_key', 64);
            $table->json('inclusions');
            $table->timestamps();
        });

        Schema::create('customers', function (Blueprint $table) {
            $table->string('id', 32)->primary();
            $table->unsignedInteger('position')->default(0);
            $table->string('name');
            $table->string('initials', 8)->default('');
            $table->string('email')->nullable();
            $table->string('phone')->nullable();
            $table->unsignedInteger('trips')->default(0);
            $table->decimal('spent', 14, 2)->default(0);
            $table->string('next_trip')->nullable();
            $table->string('lead_id', 32)->nullable();
            $table->timestamps();
        });

        Schema::create('leads', function (Blueprint $table) {
            $table->string('id', 32)->primary();
            $table->unsignedInteger('position')->default(0);
            $table->string('name');
            $table->string('email')->nullable();
            $table->string('phone')->nullable();
            $table->string('destination');
            $table->decimal('budget', 14, 2)->default(0);
            $table->unsignedSmallInteger('travellers')->default(1);
            $table->string('source', 32);
            $table->string('status', 32);
            $table->text('notes')->nullable();
            $table->string('created_label', 64);
            $table->string('follow_up', 64)->nullable();
            $table->string('quote_id', 32)->nullable();
            $table->string('booking_id', 32)->nullable();
            $table->string('customer_id', 32)->nullable();
            $table->timestamps();
        });

        Schema::create('quotes', function (Blueprint $table) {
            $table->string('id', 32)->primary();
            $table->unsignedInteger('position')->default(0);
            $table->string('lead_id', 32)->nullable();
            $table->string('customer_name');
            $table->string('email')->nullable();
            $table->string('phone')->nullable();
            $table->string('destination');
            $table->unsignedSmallInteger('travellers')->default(1);
            $table->string('travel_date', 64);
            $table->string('trip_title');
            $table->decimal('selling_price', 14, 2)->default(0);
            $table->decimal('cost_total', 14, 2)->default(0);
            $table->string('status', 32);
            $table->text('notes')->nullable();
            $table->string('created_label', 64);
            $table->string('booking_id', 32)->nullable();
            $table->timestamps();
        });

        Schema::create('bookings', function (Blueprint $table) {
            $table->string('id', 32)->primary();
            $table->unsignedInteger('position')->default(0);
            $table->string('customer');
            $table->string('initials', 8)->default('');
            $table->string('destination');
            $table->string('travel_date', 64);
            $table->unsignedSmallInteger('travellers')->default(1);
            $table->decimal('amount', 14, 2)->default(0);
            $table->decimal('paid', 14, 2)->default(0);
            $table->string('status', 32);
            $table->string('lead_id', 32)->nullable();
            $table->string('quote_id', 32)->nullable();
            $table->string('customer_id', 32)->nullable();
            $table->string('closed_at', 64)->nullable();
            $table->timestamps();
        });

        Schema::create('payments', function (Blueprint $table) {
            $table->string('id', 32)->primary();
            $table->unsignedInteger('position')->default(0);
            $table->string('booking_id', 32);
            $table->decimal('amount', 14, 2)->default(0);
            $table->string('method', 32);
            $table->string('paid_at_label', 64);
            $table->string('note')->nullable();
            $table->timestamps();
            $table->index('booking_id');
        });

        Schema::create('vendors', function (Blueprint $table) {
            $table->string('id', 32)->primary();
            $table->unsignedInteger('position')->default(0);
            $table->string('name');
            $table->string('company');
            $table->string('email')->nullable();
            $table->string('phone')->nullable();
            $table->json('rate_card')->nullable();
            $table->string('city');
            $table->string('country');
            $table->json('services');
            $table->string('currency', 8);
            $table->decimal('rate', 14, 2)->default(0);
            $table->string('terms');
            $table->decimal('pending', 14, 2)->default(0);
            $table->string('rating', 16);
            $table->timestamps();
        });

        Schema::create('accounts', function (Blueprint $table) {
            $table->string('id', 32)->primary();
            $table->unsignedInteger('position')->default(0);
            $table->string('name');
            $table->string('type', 16);
            $table->string('bank_name')->nullable();
            $table->string('account_number')->nullable();
            $table->decimal('balance', 14, 2)->default(0);
            $table->string('created_label', 64);
            $table->timestamps();
        });

        Schema::create('account_transactions', function (Blueprint $table) {
            $table->string('id', 32)->primary();
            $table->unsignedInteger('position')->default(0);
            $table->string('account_id', 32);
            $table->string('direction', 8);
            $table->decimal('amount', 14, 2)->default(0);
            $table->string('note')->nullable();
            $table->string('kind', 16);
            $table->string('created_label', 64);
            $table->timestamps();
            $table->index('account_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('account_transactions');
        Schema::dropIfExists('accounts');
        Schema::dropIfExists('vendors');
        Schema::dropIfExists('payments');
        Schema::dropIfExists('bookings');
        Schema::dropIfExists('quotes');
        Schema::dropIfExists('leads');
        Schema::dropIfExists('customers');
        Schema::dropIfExists('travel_packages');
    }
};
