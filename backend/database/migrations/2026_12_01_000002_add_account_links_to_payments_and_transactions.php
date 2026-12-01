<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->string('account_id', 32)->nullable()->after('booking_id');
            $table->string('transaction_id', 32)->nullable()->after('account_id');
        });

        Schema::table('account_transactions', function (Blueprint $table) {
            $table->string('payment_id', 32)->nullable()->after('account_id');
        });
    }

    public function down(): void
    {
        Schema::table('account_transactions', function (Blueprint $table) {
            $table->dropColumn('payment_id');
        });

        Schema::table('payments', function (Blueprint $table) {
            $table->dropColumn(['account_id', 'transaction_id']);
        });
    }
};
