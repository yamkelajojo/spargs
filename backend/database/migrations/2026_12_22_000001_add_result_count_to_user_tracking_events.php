<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Search telemetry needs to say how many products a query found. event_type is
 * a fixed enum, so the count lives in its own column: 0 marks a search that
 * found nothing (the catalogue-gap signal the analytics groups on).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('user_tracking_events', function (Blueprint $table) {
            $table->unsignedInteger('result_count')->nullable()->after('search_query');
        });
    }

    public function down(): void
    {
        Schema::table('user_tracking_events', function (Blueprint $table) {
            $table->dropColumn('result_count');
        });
    }
};
