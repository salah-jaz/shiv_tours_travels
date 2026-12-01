<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('travel_packages', function (Blueprint $table) {
            $table->string('category', 64)->nullable()->after('title');
            $table->string('departure_city', 120)->nullable()->after('category');
            $table->string('hotel_category', 64)->nullable()->after('departure_city');
            $table->string('meal_plan', 64)->nullable()->after('hotel_category');
            $table->string('pricing_basis', 32)->nullable()->after('meal_plan');
            $table->unsignedSmallInteger('min_pax')->nullable()->after('pricing_basis');
            $table->json('exclusions')->nullable()->after('inclusions');
            $table->json('expenses')->nullable()->after('exclusions');
            $table->json('charges')->nullable()->after('expenses');
            $table->json('custom_expenses')->nullable()->after('charges');
            $table->decimal('cost_total', 14, 2)->default(0)->after('custom_expenses');
            $table->text('notes')->nullable()->after('cost_total');
        });
    }

    public function down(): void
    {
        Schema::table('travel_packages', function (Blueprint $table) {
            $table->dropColumn([
                'category',
                'departure_city',
                'hotel_category',
                'meal_plan',
                'pricing_basis',
                'min_pax',
                'exclusions',
                'expenses',
                'charges',
                'custom_expenses',
                'cost_total',
                'notes',
            ]);
        });
    }
};
