<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->string('income_id', 32)->nullable()->after('transaction_id')->index();
        });

        Schema::table('incomes', function (Blueprint $table) {
            $table->string('payment_id', 32)->nullable()->after('transaction_id')->index();
        });
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropIndex(['income_id']);
            $table->dropColumn('income_id');
        });

        Schema::table('incomes', function (Blueprint $table) {
            $table->dropIndex(['payment_id']);
            $table->dropColumn('payment_id');
        });
    }
};
