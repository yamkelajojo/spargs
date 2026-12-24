<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Riders now carry a registration number, and vehicle_type is a closed
     * set (motorcycle | vehicle) instead of free text.
     */
    public function up(): void
    {
        Schema::table('riders', function (Blueprint $table) {
            $table->string('license_plate', 20)->nullable()->after('vehicle_type');
        });

        DB::table('riders')
            ->whereIn('vehicle_type', ['motorbike', 'scooter', 'bicycle', 'bike'])
            ->update(['vehicle_type' => 'motorcycle']);
        DB::table('riders')
            ->where('vehicle_type', 'car')
            ->update(['vehicle_type' => 'vehicle']);
    }

    public function down(): void
    {
        Schema::table('riders', function (Blueprint $table) {
            $table->dropColumn('license_plate');
        });
    }
};
