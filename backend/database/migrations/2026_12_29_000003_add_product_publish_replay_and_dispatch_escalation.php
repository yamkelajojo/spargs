<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->timestamp('dispatch_escalated_at')->nullable()->index()->after('dispatch_attempts');
        });

        Schema::table('products', function (Blueprint $table) {
            $table->string('data_source', 30)->default('real')->index()->after('is_active');
        });

        Schema::table('product_image_uploads', function (Blueprint $table) {
            // A consumed image token doubles as the durable idempotency key.
            // Keep this small response record after staging images expire so a
            // client can replay a successful publish after losing its response.
            $table->uuid('published_family_id')->nullable()->unique()->after('cutout_metadata');
            $table->json('published_product_ids')->nullable()->after('published_family_id');
        });
    }

    public function down(): void
    {
        Schema::table('product_image_uploads', function (Blueprint $table) {
            $table->dropUnique(['published_family_id']);
            $table->dropColumn(['published_family_id', 'published_product_ids']);
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->dropIndex(['dispatch_escalated_at']);
            $table->dropColumn('dispatch_escalated_at');
        });

        Schema::table('products', function (Blueprint $table) {
            $table->dropIndex(['data_source']);
            $table->dropColumn('data_source');
        });
    }
};
