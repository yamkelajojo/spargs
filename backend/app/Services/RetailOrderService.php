<?php

namespace App\Services;

use App\Models\Product;
use App\Models\Store;
use InvalidArgumentException;

class RetailOrderService
{
    /** Resolve the service from the actual products before choosing a store. */
    public function describe(array $productIds, array $input): array
    {
        $products = Product::whereIn('id', $productIds)->get();
        $nxiba = $products->where('department', 'nxiba')->count();
        if ($nxiba > 0 && $nxiba !== $products->count()) {
            throw new InvalidArgumentException('Nxiba items must be checked out separately.');
        }

        $service = $input['service'] ?? ($nxiba > 0 ? 'nxiba' : 'grocery');
        if (($nxiba > 0) !== ($service === 'nxiba')) {
            throw new InvalidArgumentException('The selected service does not match the items.');
        }
        if ($service === 'nxiba' && ($input['fulfilment_method'] ?? 'delivery') !== 'pickup') {
            throw new InvalidArgumentException('Nxiba orders are collection only.');
        }

        $pickup = ($input['fulfilment_method'] ?? 'delivery') === 'pickup';
        $point = $input['pickup_point'] ?? ($pickup ? 'store_counter' : null);
        if ((! $pickup && $point !== null) || ($point !== null && $point !== 'store_counter')) {
            throw new InvalidArgumentException('Choose a valid collection point.');
        }

        return ['service' => $service, 'service_group' => $service === 'nxiba' ? 'nxiba' : 'main', 'pickup_point' => $point];
    }

    public function checkStore(Store $store, array $service, string $fulfilment): void
    {
        if (! $store->offersService($service['service'])) {
            throw new InvalidArgumentException('The selected store does not offer this service.');
        }

    }

}
