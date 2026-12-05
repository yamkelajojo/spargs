<?php

return [
    'osrm_base_url' => env('OSRM_BASE_URL'),
    'valhalla_base_url' => env('VALHALLA_BASE_URL'),
    'provider' => env('ROUTING_PROVIDER', 'osrm'), // 'valhalla' | 'osrm' | 'mock' | 'haversine'
];
