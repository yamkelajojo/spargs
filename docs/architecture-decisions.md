# Architecture decisions

Short records of structural choices that keep coming up in audits. Each one is a decision, not an
open bug.

## The SKU row is the unit of sale

Nxiba size/colour variants are sibling `products` rows sharing `variant_group`, each with its own
price and store stock. Catalogue listings therefore render one card per SKU. Detail surfaces (web
`/products/{slug}`, `/nxiba/{slug}`, mobile product detail) render an option picker that links the
siblings. Grouping the listing was rejected: pagination counts, store availability and stock are all
per SKU, and a grouped query would have to pick a representative row and re-derive availability.
Revisit if the clothing catalogue grows enough that duplicate cards hurt browsing.

## The public web storefront has no store selector

Public web queries use chain-wide pricing. Checkout resolves the fulfilment store from the delivery
address (or the picked store for pickup) and the backend re-prices authoritatively, so a displayed
price can differ from the final one only transiently. Threading `store_id` through every public
query is deferred until there is a real home-store concept; mobile already gets a store from the
checkout/delivery context.

## The payment webhook is wired but disabled (v1)

`POST /api/payments/webhook` exists and is throttled, but returns 503 while the simulated driver is
active and 501 when a Stripe webhook secret is configured. Signature verification and intent
reconciliation land together with the real Stripe driver. Placement is already safe without it:
orders are idempotent by client key and promotion redemption is transactional.

## Manual dispatch may cross stores

An operator can assign a rider who belongs to another store
(`ManualDispatchTest::test_dispatch_allows_rider_from_another_store`). This is deliberate mutual aid
during rushes. The rider app still scopes visibility and claims by store and radius, and the claim
path enforces the concurrency cap.

## Shared status sets live on `OrderStatus`

`OrderStatus::dispatchable()` and `OrderStatus::activeForRider()` are the single source for query
filters and guards in dispatch, claims, rider endpoints and operations metrics. Add a status to those
methods instead of writing a new inline array.
