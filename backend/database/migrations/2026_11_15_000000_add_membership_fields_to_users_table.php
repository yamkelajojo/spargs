<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // Membership is created at registration, but these columns are
            // nullable so existing staff/rider accounts and seeded users keep
            // working until they are enrolled.
            $table->date('date_of_birth')->nullable()->after('phone');
            $table->timestamp('age_verified_at')->nullable()->after('date_of_birth');
            $table->string('membership_number', 32)->nullable()->unique()->after('age_verified_at');
            $table->timestamp('membership_joined_at')->nullable()->after('membership_number');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['membership_number']);
            $table->dropColumn([
                'date_of_birth',
                'age_verified_at',
                'membership_number',
                'membership_joined_at',
            ]);
        });
    }
};
