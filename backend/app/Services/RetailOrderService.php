<?php

namespace App\Services;

use App\Models\Product;
use App\Models\Store;
use Illuminate\Support\Collection;
use InvalidArgumentException;

class RetailOrderService
{
    /**
     * Resolve the service from the actual products before choosing a store.
     *
     * Groceries and clothing now share one order — Nxiba items can be
     * delivered too — so only an all-clothing cart keeps its own service and
     * `service_group`. A mixed cart is valid; `required_services` tells the
     * fulfilment layer every department the store must offer, so a grocery
     * store that does not carry clothing can never be picked for it.
     */
    public function describe(array $productIds, array $input): array
    {
        $products = Product::whereIn('id', $productIds)->get();
        $nxiba = $products->where('department', 'nxiba')->count();
        $allNxiba = $nxiba > 0 && $nxiba === $products->count();

        $service = $input['service'] ?? ($allNxiba ? 'nxiba' : 'grocery');
        if ($allNxiba !== ($service === 'nxiba')) {
            throw new InvalidArgumentException('The selected service does not match the items.');
        }

        $pickup = ($input['fulfilment_method'] ?? 'delivery') === 'pickup';
        $point = $input['pickup_point'] ?? ($pickup ? 'store_counter' : null);
        if ((! $pickup && $point !== null) || ($point !== null && $point !== 'store_counter')) {
            throw new InvalidArgumentException('Choose a valid collection point.');
        }

        return [
            'service' => $service,
            'service_group' => $service === 'nxiba' ? 'nxiba' : 'main',
            'pickup_point' => $point,
            'required_services' => $this->requiredServices($products, $service),
        ];
    }

    /**
     * Store services this cart needs: the headline service plus every
     * department in the cart that stores actually list as a service.
     * Departments without a store-level service (Sella) ride along on the
     * headline one, exactly as they always have.
     *
     * @return array<int, string>
     */
    private function requiredServices(Collection $products, string $service): array
    {
        $storeServices = ['grocery', 'express', 'nxiba', 'fuel', 'homeware'];
        $departments = array_intersect($products->pluck('department')->filter()->unique()->all(), $storeServices);

        return array_values(array_unique(array_merge([$service], $departments)));
    }

    /**
     * @param  array{service: string, required_services?: array<int, string>}  $service
     */
    public function checkStore(Store $store, array $service, string $fulfilment): void
    {
        foreach ($service['required_services'] ?? [$service['service']] as $required) {
            if (! $store->offersService($required)) {
                throw new InvalidArgumentException('The selected store does not offer this service.');
            }
        }
    }
}
