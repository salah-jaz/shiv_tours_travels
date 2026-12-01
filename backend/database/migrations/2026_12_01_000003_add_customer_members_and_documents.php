<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('customers', function (Blueprint $table) {
            $table->string('dob', 32)->nullable()->after('phone');
            $table->string('nationality', 64)->nullable()->after('dob');
            $table->string('city', 120)->nullable()->after('nationality');
            $table->text('address')->nullable()->after('city');
            $table->string('emergency_contact', 160)->nullable()->after('address');
        });

        Schema::table('bookings', function (Blueprint $table) {
            $table->json('member_ids')->nullable()->after('customer_id');
            $table->json('required_docs')->nullable()->after('member_ids');
        });

        Schema::create('customer_members', function (Blueprint $table) {
            $table->string('id', 32)->primary();
            $table->string('customer_id', 32);
            $table->unsignedInteger('position')->default(0);
            $table->string('name');
            $table->string('relation', 40)->default('Self');
            $table->string('phone')->nullable();
            $table->string('email')->nullable();
            $table->string('dob', 32)->nullable();
            $table->string('gender', 24)->nullable();
            $table->string('nationality', 64)->nullable();
            $table->string('passport_number', 64)->nullable();
            $table->string('passport_expiry', 32)->nullable();
            $table->string('aadhar_number', 64)->nullable();
            $table->string('pan_number', 32)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->index('customer_id');
        });

        Schema::create('member_documents', function (Blueprint $table) {
            $table->string('id', 32)->primary();
            $table->string('member_id', 32);
            $table->string('customer_id', 32);
            $table->unsignedInteger('position')->default(0);
            $table->string('type', 40);
            $table->string('label', 120)->nullable();
            $table->string('doc_number', 80)->nullable();
            $table->string('expiry_date', 32)->nullable();
            $table->string('file_name')->nullable();
            $table->string('mime_type', 120)->nullable();
            $table->longText('file_url')->nullable();
            $table->string('uploaded_at', 64)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->index('member_id');
            $table->index('customer_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('member_documents');
        Schema::dropIfExists('customer_members');

        Schema::table('bookings', function (Blueprint $table) {
            $table->dropColumn(['member_ids', 'required_docs']);
        });

        Schema::table('customers', function (Blueprint $table) {
            $table->dropColumn(['dob', 'nationality', 'city', 'address', 'emergency_contact']);
        });
    }
};
