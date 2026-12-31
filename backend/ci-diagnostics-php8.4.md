## Backend CI diagnostics (PHP 8.4)

### php -v
```
PHP 8.4.29 (cli) (built: Dec 15 2026 22:21:37) (NTS)
Copyright (c) The PHP Group
Zend Engine v4.4.29, Copyright (c) Zend Technologies
    with Zend OPcache v8.4.29, Copyright (c), by Zend Technologies
```
### captured step output
### middleware stack for cart/sync
```

  GET|HEAD   api/cart ................................ Api\CartController@show
  POST       api/cart/sync ........................... Api\CartController@sync

                                                            Showing [2] routes

```
### middleware stack for rider available-orders
```

  GET|HEAD       api/rider/available-orders Api\RiderController@availableOrde…

                                                            Showing [1] routes

```
#### artisan-keygen.log
```

   INFO  Application key set successfully.  

```
#### package-discover.log
```

  [37;44m INFO [39;49m Discovering packages.  

  laravel/pail [90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m [32;1mDONE[39;22m
  laravel/sail [90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m [32;1mDONE[39;22m
  laravel/sanctum [90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m [32;1mDONE[39;22m
  laravel/tinker [90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m [32;1mDONE[39;22m
  nesbot/carbon [90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m [32;1mDONE[39;22m
  nunomaduro/collision [90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m [32;1mDONE[39;22m
  nunomaduro/termwind [90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m[90m.[39m [32;1mDONE[39;22m

```
#### phpunit.log
```

   PASS  Tests\Feature\ExampleTest
  ✓ the application returns a successful response                        0.01s  

   PASS  Tests\Feature\FavoritesApiTest
  ✓ customer can favorite and list                                       0.01s  
  ✓ duplicate favorite is 409 not 500                                    0.01s  
  ✓ unfavorite is idempotent                                             0.01s  
  ✓ check endpoint reports favorited state                               0.01s  
  ✓ guest gets 401                                                       0.01s  

   PASS  Tests\Feature\FulfillmentApiTest
  ✓ validate returns the resolved store for a fulfillable cart           0.01s  
  ✓ inactive stores are never suggested                                  0.01s  
  ✓ validate rejects malformed payloads                                  0.01s  
  ✓ nearest store endpoint reports a store or null                       0.01s  

   PASS  Tests\Feature\HistoryCascadeGuardsTest
  ✓ category with products cannot be deleted                             0.01s  
  ✓ empty category can be deleted                                        0.01s  
  ✓ store with delivered order history cannot be deleted                 0.01s  
  ✓ store without history can be deleted                                 0.01s  
  ✓ rider with reviews cannot be deleted                                 0.01s  
  ✓ product stock rows are not orphaned by category delete guard         0.01s  

   PASS  Tests\Feature\ManualDispatchTest
  ✓ manager can list pending dispatch orders for their store             0.03s  
  ✓ manager can manually dispatch order to specific rider                0.02s  
  ✓ operations assign rejects order from another store                   0.01s  
  ✓ operations suggestion hides other stores orders                      0.01s  
  ✓ dispatch allows rider from another store                             0.02s  
  ✓ manager can reassign already claimed order                           0.02s  
  ✓ dispatch rejects rider with deactivated account                      0.01s  
  ✓ reassign rejects rider already at concurrent cap                     0.02s  
  ✓ pending list applies exact radius within the search box              0.01s  
  ✓ reassign rejects order from different store                          0.02s  
  ✓ developer requires explicit store id                                 0.02s  

   PASS  Tests\Feature\MembershipTest
  ✓ registration requires a date of birth                                0.01s  
  ✓ under 18 registration is rejected                                    0.01s  
  ✓ adult registration creates an active membership                      0.02s  
  ✓ membership numbers are unique per member                             0.03s  
  ✓ member is exactly 18 can register                                    0.02s  
  ✓ non member users are not treated as members                          0.01s  

   PASS  Tests\Feature\MigrationRollbackTest
  ✓ nullable store id migration can roll back                            0.03s  

   PASS  Tests\Feature\NxibaAndFuelTest
  ✓ catalogue can be scoped to the nxiba department                      0.01s  
  ✓ nxiba product detail exposes variant siblings with stock             0.01s  
  ✓ fuel price board returns active grades for the station               0.01s  
  ✓ fuel price board 404s when the station does not exist                0.01s  

   PASS  Tests\Feature\OperationsMetricsTest
  ✓ delivered today counts deliveries made today not orders created tod… 0.01s  
  ✓ active deliveries counts orders actually with a rider on the road    0.01s  

   PASS  Tests\Feature\OrderExpiryScheduleTest
  ✓ expire unpaid card command is scheduled every minute                 0.01s  
  ✓ dispatch retry sweeper is scheduled                                  0.01s  

   PASS  Tests\Feature\OrderLifecycleApiTest
  ✓ customer order journey list show cancel                              0.03s  
  ✓ customer cannot view another customers order                         0.02s  
  ✓ cancelling twice is rejected                                         0.02s  

   PASS  Tests\Feature\OrderPlacementTest
  ✓ customer can place an order                                          0.03s  
  ✓ sale created by another store is applied at checkout                 0.02s  
  ✓ order with no available rider enters retrying and clears cart        0.02s  
  ✓ order defaults to cash on delivery                                   0.02s  
  ✓ ozow and payfast simulated orders are not dispatched until payment…  0.04s  
  ✓ placing an order clears the server cart                              0.02s  
  ✓ failed placement leaves server cart intact                           0.01s  
  ✓ order requires delivery coordinates                                  0.01s  
  ✓ customer can view own order                                          0.01s  
  ✓ customer cannot view others order                                    0.01s  
  ✓ customer can cancel own order                                        0.01s  
  ✓ customer cannot cancel others order                                  0.02s  
  ✓ customer cannot cancel out for delivery order                        0.01s  
  ✓ customer can confirm own delivery                                    0.01s  
  ✓ customer cannot confirm others order                                 0.01s  

   PASS  Tests\Feature\PaymentGatewayConfigTest
  ✓ simulated driver is the default gateway                              0.01s  
  ✓ unsupported gateway driver fails with an actionable configuration e… 0.01s  
  ✓ configuration does not expose live ozow or payfast drivers           0.01s  

   PASS  Tests\Feature\PaymentGatewayTest
  ✓ intent creation is idempotent and stored on the order                0.01s  
  ✓ ozow and payfast orders use the simulator and store the selected pr… 0.02s  
  ✓ cancelling a paid ozow order refunds it through the simulator        0.02s  
  ✓ cancelling a paid payfast order refunds it through the simulator     0.02s  
  ✓ staff can refund ozow and payfast payments through the simulator     0.03s  
  ✓ confirming a successful intent marks the order paid once             0.02s  
  ✓ a wrong client secret cannot confirm                                 0.01s  
  ✓ a declined test card keeps the order pending with an error           0.01s  
  ✓ ozow and payfast declines keep the order pending with a provider er… 0.02s  
  ✓ expired payment window rejects intent creation and confirmation wit… 0.02s  
  ✓ customer cancellation of paid card order refunds through api         0.02s  
  ✓ customer cancellation of paid ozow order refunds through api         0.02s  
  ✓ customer cancellation of paid payfast order refunds through api      0.02s  
  ✓ customer cancellation of unpaid online order does not refund         0.02s  
  ✓ customer cancellation of cash order does not refund                  0.01s  
  ✓ customer cancellation of refunded order does not double refund       0.02s  
  ✓ a refund moves the order and writes a refund transaction             0.02s  
  ✓ the webhook is wired but disabled for the simulated driver           0.01s  

   PASS  Tests\Feature\PaymentIntentProviderBackfillMigrationTest
  ✓ migration backfills only unambiguous legacy simulated records        0.02s  
  ✓ migration sets the provider column default to stripe                 0.01s  

   PASS  Tests\Feature\PaymentProviderCompatibilityTest
  ✓ legacy simulated provider resolves from metadata for api reads and…  0.01s  
  ✓ legacy simulated live intent is reused on retry and resolves from t… 0.01s  
  ✓ legacy simulated intent confirms and refunds with the order provide… 0.02s  
  ✓ legacy simulated provider is not relabelled when evidence conflicts… 0.01s  
  ✓ canonical provider is never overridden by metadata or order fallbac… 0.01s  
  ✓ customer can view own payment intent including client secret         0.01s  
  ✓ assigned rider can view payment intent without client secret         0.01s  
  ✓ unassigned rider cannot view payment intent                          0.01s  
  ✓ unrelated customer cannot view payment intent                        0.01s  

   PASS  Tests\Feature\PersonalisedRecommendationsTest
  ✓ a customer with history gets personalised recommendations            0.02s  
  ✓ the affinity join qualifies its timestamp column                     0.28s  
  ✓ viewed products are boosted by the novelty signal                    0.02s  
  ✓ recommendations carry usable media urls                              0.01s  

   PASS  Tests\Feature\PickupOrderTest
  ✓ customer can place a pickup order without delivery details           0.02s  
  ✓ pickup order does not notify riders and keeps the cart clearing      0.02s  
  ✓ pickup requires a store                                              0.01s  
  ✓ pickup from a store that cannot fulfil the cart is rejected          0.01s  
  ✓ store moves a pickup order through ready and the customer confirms…  0.02s  
  ✓ ready is rejected for delivery orders and out for delivery for pick… 0.01s  
  ✓ pickup order cannot be manually dispatched to a rider                0.02s  
  ✓ pickup collection marks items bought without changing store availab… 0.02s  
  ✓ cancelling a pickup order leaves store availability unchanged        0.02s  
  ✓ pickup orders do not appear in the store dispatch queue              0.02s  
  ✓ pickup with stray delivery fields stores nulls                       0.02s  
  ✓ pickup order money cents mirrors are exact                           0.02s  
  ✓ pickup orders never appear in rider available orders                 0.01s  
  ✓ rider cannot claim a pickup order                                    0.01s  
  ✓ customer can cancel a ready pickup order before collecting           0.01s  

   PASS  Tests\Feature\PricingConfigTest
  ✓ pricing endpoint reports configured fee and threshold                0.01s  
  ✓ delivery below threshold is charged                                  0.02s  
  ✓ delivery at or above threshold is free                               0.03s  

   PASS  Tests\Feature\ProductAvailabilityTest
  ✓ product list and detail only expose inventory from active stores     0.02s  

   PASS  Tests\Feature\ProductCarouselTest
  ✓ trending endpoint is not shadowed by slug route                      0.01s  
  ✓ popular returns delivered order products                             0.01s  
  ✓ new arrivals returns recent products without error                   0.01s  
  ✓ trending returns empty array when no orders                          0.01s  

   PASS  Tests\Feature\ProductIndexTest
  ✓ index respects per page param                                        0.02s  
  ✓ index filters by multiple category slugs                             0.02s  
  ✓ index defaults to twenty per page                                    0.02s  
  ✓ index caps per page at one hundred                                   0.05s  
  ✓ index ignores non numeric per page                                   0.02s  

   PASS  Tests\Feature\ProductSearchRankingTest
  ✓ exact name beats prefix beats phrase beats tag only                  0.01s  
  ✓ every word must match somewhere                                      0.01s  
  ✓ it matches descriptions and category names too                       0.01s  
  ✓ inactive products never match                                        0.01s  
  ✓ an unknown term returns nothing                                      0.01s  

   PASS  Tests\Feature\ProductionSeederSafetyTest
  ✓ production database seed creates catalogue without demo data or sto… 0.11s  
  ✓ production product seed preserves existing product values and does…  0.09s  
  ✓ production category seed deactivates only products in legacy catego… 0.01s  

   PASS  Tests\Feature\ProfileApiTest
  ✓ customer identity is locked after registration                       0.01s  
  ✓ changing email resets verification                                   0.01s  
  ✓ keeping the same email keeps verification                            0.01s  
  ✓ email conflicts are 422                                              0.01s  
  ✓ changing email sends a new verification email                        0.01s  
  ✓ unchanged email sends no verification email                          0.01s  
  ✓ role is not mass assignable                                          0.01s  

   PASS  Tests\Feature\PromotionRedemptionTest
  ✓ validate rejects fully redeemed codes                                0.01s  
  ✓ validate rejects expired codes                                       0.01s  
  ✓ validate rejects orders below the minimum                            0.01s  
  ✓ validate computes percentage discount                                0.01s  
  ✓ validate caps fixed discounts at the subtotal                        0.01s  
  ✓ apply is a quote and does not consume a use                          0.01s  
  ✓ apply still refuses a fully redeemed code                            0.01s  
  ✓ placing an order redeems the promotion once                          0.02s  
  ✓ product sale flows into the simulated payment amount                 0.02s  
  ✓ store special flows into the simulated payment amount                0.02s  
  ✓ a replayed order does not redeem twice                               0.02s  
  ✓ a fully redeemed code rejects the order without creating it          0.01s  
  ✓ cancelling the order releases the promotion use                      0.02s  

   PASS  Tests\Feature\PublicCatalogueTest
  ✓ guest can list stores and view one by slug                           0.02s  
  ✓ guest can browse categories and products                             0.01s  
  ✓ guest can read recipes and unpublished are hidden                    0.01s  
  ✓ guest can read careers and community posts                           0.01s  
  ✓ guest can submit a contact message                                   0.01s  
  ✓ contact validation rejects garbage                                   0.01s  

   PASS  Tests\Feature\PushNotificationTest
  ✓ cancelled transition pushes notification                             0.01s  
  ✓ retrying transition pushes notification                              0.01s  
  ✓ delivered transition pushes notification                             0.01s  
  ✓ notification listener is queued not synchronous                      0.01s  
  ✓ no push without token                                                0.01s  

   PASS  Tests\Feature\RecommendationsEndpointTest
  ✓ cold start returns recommendations for new customer                  0.01s  
  ✓ inactive products are never recommended                              0.01s  
  ✓ guest gets 401                                                       0.01s  

   PASS  Tests\Feature\RelatedProductsTest
  ✓ related endpoint returns same category first and excludes self       0.02s  
  ✓ bought together beats plain category siblings                        0.02s  
  ✓ sparse results are backfilled with popular products                  0.02s  
  ✓ related returns 404 for unknown or inactive slug                     0.01s  

   PASS  Tests\Feature\RiderApprovalTest
  ✓ pending rider cannot claim an order                                  0.01s  
  ✓ pending rider cannot list available orders                           0.01s  
  ✓ pending rider profile reports pending approval                       0.01s  
  ✓ approved rider can claim an order                                    0.01s  
  ✓ suspended rider cannot claim even when approved                      0.01s  

   PASS  Tests\Feature\RiderAuditTrailTest
  ✓ availability toggle is audited with the riders own user id           0.01s  
  ✓ approval suspension and unsuspension are audited                     0.01s  
  ✓ store assignment is audited                                          0.01s  
  ✓ manual dispatch and reassign are audited                             0.02s  

   PASS  Tests\Feature\RiderLocationTest
  ✓ customer can view rider location for their order                     0.01s  
  ✓ returns null when order has no rider                                 0.01s  
  ✓ returns null when rider has no location                              0.01s  
  ✓ cannot view other customers order rider location                     0.01s  
  ✓ returns most recent location when multiple exist                     0.01s  
  ✓ rider can update location                                            0.01s  
  ✓ rider location update sets recorded at                               0.01s  
  ✓ rider location update keeps previous points for the delivery trail   0.01s  
  ✓ non rider cannot update location                                     0.01s  
  ✓ location update requires valid coordinates                           0.02s  
  ✓ rider location update attaches to active orders only                 0.01s  
  ✓ customer can view order scoped rider trail                           0.01s  
  ✓ trail returns null when order has no rider                           0.01s  
  ✓ cannot view other customers order trail                              0.01s  
  ✓ customer can download order scoped rider trail as gpx                0.01s  
  ✓ gpx download is empty but valid when order has no rider              0.01s  
  ✓ cannot download other customers order trail gpx                      0.01s  
  ✓ gpx download omits route when valhalla fails                         0.32s  
  ✓ gpx download includes road matched route from valhalla               0.01s  

   PASS  Tests\Feature\RiderOrderGuardApiTest
  ✓ mark items bought rejects an order cancelled by the customer         0.03s  
  ✓ out for delivery returns 422 and order stays cancelled               0.01s  
  ✓ rider cannot advance out for delivery with unbought items            0.01s  

   PASS  Tests\Feature\RiderRegistrationTest
  ✓ rider registration with preferred store creates pending rider for t… 0.02s  
  ✓ rider registration without store stays unassigned                    0.02s  
  ✓ rider registration rejects unknown store                             0.01s  

   PASS  Tests\Feature\RoutingEndpointTest
  ✓ geometry returns metrics even when osrm is unavailable               0.01s  
  ✓ geometry returns osrm geometry and metrics                           0.01s  
  ✓ route endpoint shape is unchanged                                    0.01s  
  ✓ geometry returns valhalla geometry and precision                     0.01s  
  ✓ geometry rejects out of range coordinates                            0.01s  
  ✓ navigation passthrough forwards body verbatim to valhalla            0.01s  
  ✓ navigation passthrough rejects malformed body                        0.01s  
  ✓ navigation passthrough returns 502 when valhalla unavailable         0.01s  

   PASS  Tests\Feature\SalesAndBannersTest
  ✓ logistics officer is locked out of sales                             0.01s  
  ✓ store operator sees only own store sales                             0.02s  
  ✓ owner cannot touch another store sale                                0.02s  
  ✓ owner create forces own store                                        0.01s  
  ✓ developer can create chain wide sale                                 0.01s  
  ✓ product sync attaches and detaches                                   0.02s  
  ✓ product sync cannot touch foreign store sale                         0.01s  
  ✓ product sync rejects unavailable products                            0.01s  
  ✓ store created sale accepts products available in any spargs store    0.02s  
  ✓ chain wide sale accepts product available anywhere                   0.02s  
  ✓ product sync cannot add to inactive store sale                       0.01s  
  ✓ public special show returns sale with products                       0.02s  
  ✓ public special show 404 for unknown slug                             0.01s  
  ✓ public special show includes ended sale with flag                    0.01s  
  ✓ sale banner gets sale cta on every slide                             0.01s  
  ✓ standalone banner stays standalone                                   0.01s  
  ✓ public banner feed can be scoped to a store                          0.01s  
  ✓ public banners expose special summary for sale banners               0.01s  
  ✓ owner cannot link another stores sale                                0.01s  
  ✓ owner can remove banner from own sale                                0.01s  
  ✓ remove banner requires ownership                                     0.02s  
  ✓ remove banner from sale without banner returns 404                   0.01s  
  ✓ unavailable sale products are visible to staff and return when stoc… 0.02s  

   PASS  Tests\Feature\SearchTrackingTest
  ✓ a zero result search is recorded as such                             0.02s  
  ✓ a search with results records the count                              0.01s  
  ✓ guests are never stored                                              0.01s  
  ✓ category filter taps are not counted as searches                     0.01s  

   PASS  Tests\Feature\SeededCatalogueMediaTest
  ✓ every seeded product image resolves to a real file                   0.20s  
  ✓ every seeded product images array resolves to real files             0.20s  
  ✓ every catalogue image can be rebuilt from the source assets          0.19s  
  ✓ no catalogue endpoint emits a dead or svg media url                  0.26s  
  ✓ store inventory emits only resolvable media urls                     0.24s  

   PASS  Tests\Feature\SharedProductPublishReplayTest
  ✓ publish replay returns the same products without duplicates          0.02s  

   PASS  Tests\Feature\SpecialsEndpointTest
  ✓ index lists only active specials within their window                 0.01s  
  ✓ products carry availability and effective price                      0.02s  
  ✓ inactive products are hidden from specials                           0.01s  
  ✓ index shows all sales in each store                                  0.03s  
  ✓ show filters stock by selected store not sale owner                  0.02s  
  ✓ sale includes variant prices and store availability                  0.01s  
  ✓ catalogue applies store created sales at all stores                  0.01s  

   PASS  Tests\Feature\StaffManagementTest
  ✓ owner can hire store staff                                           0.01s  
  ✓ hired staff can use manager routes without a global role change      0.02s  
  ✓ owner can fire store staff                                           0.01s  
  ✓ owner can list store roster                                          0.01s  
  ✓ developer can list store roster                                      0.01s  
  ✓ roster is scoped to one store                                        0.01s  
  ✓ store manager cannot list roster                                     0.01s  
  ✓ store manager cannot hire staff                                      0.01s  

   PASS  Tests\Feature\StaffPurchaseGuardTest
  ✓ store manager cannot place a customer order                          0.01s  
  ✓ developer cannot place a customer order                              0.01s  
  ✓ customer still reaches order validation                              0.01s  

   PASS  Tests\Feature\StaffRiderManagementTest
  ✓ store manager lists own store and unassigned riders only             0.02s  
  ✓ developer lists riders chain wide and can filter by store            0.01s  
  ✓ store manager approves pending rider of own store                    0.01s  
  ✓ store manager cannot approve rider of another store                  0.01s  
  ✓ store manager assigns unassigned rider to own store without touchin… 0.01s  
  ✓ store manager cannot move rider to another store                     0.01s  
  ✓ store manager suspends and unsuspends own rider                      0.01s  
  ✓ store manager cannot suspend rider of another store                  0.01s  
  ✓ show returns rider detail with last location and paginated history   0.02s  
  ✓ show is forbidden for another stores rider                           0.01s  
  ✓ show allows an unassigned rider so they can be assigned              0.01s  
  ✓ riders endpoints reject customer role                                0.01s  

   PASS  Tests\Feature\StoreOrderApiTest
  ✓ orders are scoped to the managers store                              0.02s  
  ✓ store inventory returns root relative product image paths            0.01s  
  ✓ store inventory falls back to a raster placeholder for missing imag… 0.01s  
  ✓ store orders include every product snapshot                          0.01s  
  ✓ per page is capped                                                   0.01s  
  ✓ status update on another stores order is 404                         0.01s  
  ✓ invalid transition is 409                                            0.01s  
  ✓ valid transition succeeds                                            0.01s  

   PASS  Tests\Feature\TrackingEndpointTest
  ✓ view endpoint captures behavioral signal                             0.01s  
  ✓ search endpoint captures explicit intent                             0.01s  
  ✓ contact endpoint captures strong purchase intent                     0.01s  
  ✓ all tracking endpoints use rate limiting                             0.01s  
  ────────────────────────────────────────────────────────────────────────────  
   FAILED  Tests\Unit\MapLayersServiceTest > routes includes active delivery…   
  Failed asserting that an array is not empty.

  at tests/Unit/MapLayersServiceTest.php:189
    185▕         ]);
    186▕ 
    187▕         $result = $this->service->getLayers($this->store);
    188▕ 
  ➜ 189▕         $this->assertNotEmpty($result['routes']);
    190▕         $this->assertEquals($rider->id, $result['routes'][0]['rider_id']);
    191▕     }
    192▕ 
    193▕     public function test_routes_empty_when_no_active_deliveries(): void

  1   tests/Unit/MapLayersServiceTest.php:189


  Tests:    1 failed, 637 passed (3679 assertions)
  Duration: 12.33s

```
### bootstrap/cache
```
total 40
drwxr-xr-x 2 runner runner  4096 Dec 31 11:42 .
drwxr-xr-x 3 runner runner  4096 Dec 31 11:42 ..
-rw-r--r-- 1 runner runner    14 Dec 31 11:42 .gitignore
-rwxr-xr-x 1 runner runner   960 Dec 31 11:42 packages.php
-rwxr-xr-x 1 runner runner 21492 Dec 31 11:42 services.php
```
