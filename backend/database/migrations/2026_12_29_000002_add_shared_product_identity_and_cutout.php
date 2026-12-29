<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        if (DB::connection()->getDriverName() === 'mysql') {
            foreach ([
                'chk_store_product_stock_non_negative',
                'chk_store_product_reserved_non_negative',
                'chk_store_product_reserved_within_stock',
            ] as $constraint) {
                $exists = DB::selectOne(
                    'SELECT 1 AS present FROM information_schema.table_constraints WHERE constraint_schema = DATABASE() AND table_name = ? AND constraint_name = ? AND constraint_type = \'CHECK\' LIMIT 1',
                    ['store_product', $constraint],
                );
                if ($exists !== null) {
                    DB::statement("ALTER TABLE `store_product` DROP CHECK `{$constraint}`");
                }
            }
        }

        Schema::table('products', function (Blueprint $table) {
            $table->string('sku', 48)->nullable()->unique()->after('id');
            $table->string('barcode', 80)->nullable()->unique()->after('sku');
            $table->string('cutout_image')->nullable()->after('image');
            $table->json('cutout_metadata')->nullable()->after('cutout_image');
        });

        Schema::create('product_image_uploads', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('token', 64)->unique();
            $table->string('original_path');
            $table->string('cutout_path');
            $table->json('cutout_metadata');
            $table->timestamp('expires_at')->index();
            $table->timestamps();
        });

        // Keep a migration-only snapshot so rollback can restore values. The
        // application never reads this archive as inventory state.
        if (! Schema::hasTable('store_product_legacy_values')) {
            Schema::create('store_product_legacy_values', function (Blueprint $table) {
                $table->unsignedBigInteger('store_product_id')->primary();
                $table->integer('stock_quantity');
                $table->integer('reserved_quantity');
                $table->decimal('price_override', 8, 2)->nullable();
                $table->timestamp('archived_at');
            });
        }
        DB::table('store_product')->orderBy('id')->chunkById(500, function ($rows): void {
            $archive = $rows->map(fn ($row) => [
                'store_product_id' => $row->id,
                'stock_quantity' => $row->stock_quantity,
                'reserved_quantity' => $row->reserved_quantity,
                'price_override' => $row->price_override,
                'archived_at' => now(),
            ])->all();
            DB::table('store_product_legacy_values')->insertOrIgnore($archive);
        });

        Schema::table('store_product', function (Blueprint $table) {
            $table->dropColumn(['stock_quantity', 'reserved_quantity', 'price_override']);
        });

        DB::table('stores')->where('is_active', true)->orderBy('id')->chunkById(100, function ($stores): void {
            foreach ($stores as $store) {
                DB::table('products')->where('is_active', true)->whereNull('deleted_at')
                    ->orderBy('id')->chunkById(500, function ($products) use ($store): void {
                        $rows = $products->map(fn ($product) => [
                            'store_id' => $store->id,
                            'product_id' => $product->id,
                            'is_available' => true,
                            'created_at' => now(),
                            'updated_at' => now(),
                        ])->all();
                        DB::table('store_product')->insertOrIgnore($rows);
                    });
            }
        });
    }

    public function down(): void
    {
        Schema::table('store_product', function (Blueprint $table) {
            $table->integer('stock_quantity')->default(0);
            $table->integer('reserved_quantity')->default(0);
            $table->decimal('price_override', 8, 2)->nullable();
        });
        if (Schema::hasTable('store_product_legacy_values')) {
            DB::table('store_product_legacy_values')->orderBy('store_product_id')->chunkById(500, function ($rows): void {
                foreach ($rows as $row) {
                    DB::table('store_product')->where('id', $row->store_product_id)->update([
                        'stock_quantity' => $row->stock_quantity,
                        'reserved_quantity' => $row->reserved_quantity,
                        'price_override' => $row->price_override,
                    ]);
                }
            }, 'store_product_id');
            Schema::drop('store_product_legacy_values');
        }
        Schema::dropIfExists('product_image_uploads');
        Schema::table('products', function (Blueprint $table) {
            $table->dropUnique(['sku']);
            $table->dropUnique(['barcode']);
            $table->dropColumn(['sku', 'barcode', 'cutout_image', 'cutout_metadata']);
        });
        if (DB::connection()->getDriverName() === 'mysql') {
            DB::statement('ALTER TABLE `store_product` ADD CONSTRAINT `chk_store_product_stock_non_negative` CHECK (`stock_quantity` >= 0)');
            DB::statement('ALTER TABLE `store_product` ADD CONSTRAINT `chk_store_product_reserved_non_negative` CHECK (`reserved_quantity` >= 0)');
            DB::statement('ALTER TABLE `store_product` ADD CONSTRAINT `chk_store_product_reserved_within_stock` CHECK (`reserved_quantity` <= `stock_quantity`)');
        }
    }
};
