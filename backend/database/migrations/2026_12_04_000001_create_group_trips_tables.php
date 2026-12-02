<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('group_trips', function (Blueprint $table) {
            $table->string('id', 32)->primary();
            $table->unsignedInteger('position')->default(0);
            $table->string('title');
            $table->string('destination');
            $table->string('departure_city', 120)->nullable();
            $table->string('departure_date', 64);
            $table->string('return_date', 64)->nullable();
            $table->unsignedSmallInteger('nights')->default(4);
            $table->unsignedSmallInteger('days')->default(5);
            $table->unsignedSmallInteger('total_seats')->default(30);
            $table->unsignedSmallInteger('min_seats')->nullable();
            $table->decimal('price_per_person', 14, 2)->default(0);
            $table->decimal('token_amount', 14, 2)->nullable();
            $table->string('captain_name', 120)->nullable();
            $table->string('captain_phone', 64)->nullable();
            $table->string('package_id', 32)->nullable();
            $table->string('status', 32)->default('Announced');
            $table->text('announcement_text')->nullable();
            $table->json('highlights')->nullable();
            $table->text('notes')->nullable();
            $table->string('image_key', 64)->nullable();
            $table->string('created_label', 64);
            $table->timestamps();
        });

        Schema::create('group_trip_members', function (Blueprint $table) {
            $table->string('id', 32)->primary();
            $table->string('group_trip_id', 32)->index();
            $table->unsignedInteger('position')->default(0);
            $table->string('name');
            $table->string('phone', 64);
            $table->string('email')->nullable();
            $table->string('city', 120)->nullable();
            $table->string('gender', 16)->nullable();
            $table->unsignedSmallInteger('age')->nullable();
            $table->unsignedSmallInteger('seats')->default(1);
            $table->string('room_preference', 40)->nullable();
            $table->decimal('total_amount', 14, 2)->default(0);
            $table->decimal('paid_amount', 14, 2)->default(0);
            $table->string('status', 32)->default('Joined');
            $table->string('joined_at', 64);
            $table->text('notes')->nullable();
            $table->string('customer_id', 32)->nullable();
            $table->string('booking_id', 32)->nullable();
            $table->string('lead_id', 32)->nullable();
            $table->timestamps();
        });

        Schema::table('bookings', function (Blueprint $table) {
            $table->string('group_trip_id', 32)->nullable()->after('customer_id');
        });
    }

    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropColumn(['group_trip_id']);
        });

        Schema::dropIfExists('group_trip_members');
        Schema::dropIfExists('group_trips');
    }
};
