<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('banner_creatives', function (Blueprint $table) {
            // New-format banner: template id, copy, badge, dates, CTA and
            // product ids. Legacy banners keep their slides untouched.
            $table->json('design')->nullable()->after('slides');
            $table->unsignedBigInteger('views')->default(0)->after('design');
            $table->unsignedBigInteger('clicks')->default(0)->after('views');
        });
    }

    public function down(): void
    {
        Schema::table('banner_creatives', function (Blueprint $table) {
            $table->dropColumn(['design', 'views', 'clicks']);
        });
    }
};
