<?php

use App\Enums\OrderStatus;
use App\Jobs\RetryDispatch;
use App\Models\Order;
use App\Models\ProductImageUpload;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Pending card checkouts remain payable for 15 minutes; expire them even if
// the customer closes the app before returning from the payment screen.
Schedule::command('orders:expire-unpaid-card')->everyMinute()->withoutOverlapping();

Schedule::call(function () {
    ProductImageUpload::where('expires_at', '<=', now())->chunkById(100, function ($uploads) {
        foreach ($uploads as $upload) {
            File::delete([public_path($upload->original_path), public_path($upload->cutout_path)]);
            if ($upload->published_product_ids === null) {
                $upload->delete();
            }
        }
    });
})->hourly()->name('product-image-preview-cleanup');

// Safety net for the dispatch retry chain: if a queue worker died mid-chain
// (or the database queue stalled), orders can strand in `retrying` forever.
// Re-enqueue anything that hasn't progressed in 5 minutes; DispatchService
// enforces max_attempts and cancels exhausted orders.
Schedule::call(function () {
    Order::where('status', OrderStatus::Retrying)
        ->where('updated_at', '<', now()->subMinutes(5))
        ->each(fn (Order $order) => RetryDispatch::dispatch($order));
})->everyFiveMinutes()->name('dispatch-retry-sweeper');
