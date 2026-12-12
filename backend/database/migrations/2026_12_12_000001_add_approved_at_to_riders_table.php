<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('riders', function (Blueprint $table) {
            // Null means the rider registered but no store has approved them yet:
            // they can log in, but cannot claim or be dispatched work.
            $table->timestamp('approved_at')->nullable()->after('suspended_at');
        });

        // Every rider that existed before this feature was already treated as
        // active; only riders registering from now on start pending.
        DB::table('riders')->update(['approved_at' => now()]);
    }

    public function down(): void
    {
        Schema::table('riders', function (Blueprint $table) {
            $table->dropColumn('approved_at');
        });
    }
};
