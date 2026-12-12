<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('expenses', function (Blueprint $table) {
            $table->string('id', 32)->primary();
            $table->unsignedInteger('position')->default(0);
            $table->string('title');
            $table->string('category', 64);
            $table->decimal('amount', 14, 2)->default(0);
            $table->string('date_label', 64);
            $table->string('status', 32);
            $table->string('payment_method', 32);
            $table->string('account_id', 32)->nullable()->index();
            $table->string('vendor_id', 32)->nullable();
            $table->string('vendor_name')->nullable();
            $table->string('booking_id', 32)->nullable();
            $table->string('reference', 120)->nullable();
            $table->text('notes')->nullable();
            $table->string('transaction_id', 32)->nullable();
            $table->string('created_label', 64);
            $table->timestamps();
        });

        Schema::create('incomes', function (Blueprint $table) {
            $table->string('id', 32)->primary();
            $table->unsignedInteger('position')->default(0);
            $table->string('title');
            $table->string('category', 64);
            $table->decimal('amount', 14, 2)->default(0);
            $table->string('date_label', 64);
            $table->string('status', 32);
            $table->string('payment_method', 32);
            $table->string('account_id', 32)->nullable()->index();
            $table->string('customer_id', 32)->nullable();
            $table->string('customer_name')->nullable();
            $table->string('booking_id', 32)->nullable();
            $table->string('vendor_id', 32)->nullable();
            $table->string('vendor_name')->nullable();
            $table->string('reference', 120)->nullable();
            $table->text('notes')->nullable();
            $table->string('transaction_id', 32)->nullable();
            $table->string('created_label', 64);
            $table->timestamps();
        });

        Schema::table('account_transactions', function (Blueprint $table) {
            $table->string('expense_id', 32)->nullable()->after('payment_id')->index();
            $table->string('income_id', 32)->nullable()->after('expense_id')->index();
            $table->string('category', 64)->nullable()->after('kind');
        });
    }

    public function down(): void
    {
        Schema::table('account_transactions', function (Blueprint $table) {
            $table->dropIndex(['expense_id']);
            $table->dropIndex(['income_id']);
            $table->dropColumn(['expense_id', 'income_id', 'category']);
        });

        Schema::dropIfExists('incomes');
        Schema::dropIfExists('expenses');
    }
};
