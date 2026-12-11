# Releases

## VERSION 3.8.0 - 2026-12-11
- feat(payment): type `network_transaction_link_id` in `expanded.gateway.reference` (`GatewayReference`), so the Mastercard Transaction Link ID can be resent as `network_data.transaction_link_id` in the next credential-on-file charge. `GatewayReference.network_data` is removed (breaking at compile time only): the API never returns it in that node, so it was always `undefined`. `network_data` in `point_of_interaction` and the `forward_data` types are unchanged.
- fix: the `expandResponseNodes` request option now sends the documented `X-Expand-Response-Nodes` header instead of `X-Expand-Responde-Nodes`. The option is unchanged and the API accepts both spellings; `AppConfig.Headers.EXPAND_RESPONDE_NODES` is kept as a deprecated alias. Test mocks that assert the old header name must be updated.
- docs(payment): add a credential-on-file Payments API example (CIT, recurring MIT, unscheduled MIT).
- feat(payment): type the optional `point_of_interaction.location` (`state_id`, `source`) in `PointOfInteractionRequest` and in the `PointOfInteraction` response, so sellers that need the state for tax purposes can send it with credential-on-file data without TypeScript errors.

## VERSION 3.7.0 - 2026-12-02
- feat(order): add Point order event simulation, split receiver and Checkout Pro participant refunds, search pagination fields, and opt-in cancellation at the terminal.
- feat(order): complete Split Payments 1:N request and response types, QR and shipment models, taxes, discounts, cash-out details, and channel-specific payment and card fields.
- fix(order): correct Point configuration types and event validation type narrowing; align HTTP response header types with the transport metadata.

## VERSION 3.6.2 - 2026-11-10
- fix: preserve API error details when the response has no message and handle bodies that cannot be serialized

## VERSION 3.6.1 - 2026-09-04
- fix(security): encode path segments to prevent path traversal via ID params in `Payment`, `PaymentRefund`, `AdvancedPayment`, `DisbursementRefund`, `MerchantOrder`, and `CardToken` clients (MPPARTNERS-3567)
- fix(ci): align CD Node.js version with `.nvmrc` — bump `.nvmrc` to v22 LTS, add 22.x/24.x coverage to the CI matrix, and point `cd.yml` at `node-version-file: .nvmrc` (closes #468)

## VERSION 3.6.0 - 2026-08-27
- feat(order): add `automatic_payments.subscription` request and response support

## VERSION 3.5.1 - 2026-08-26
- fix: correct credential-on-file `network_data` nesting and field names in Payment requests and responses
- fix: add missing credential-on-file subscription and gateway-reference response fields
- ci: publish to npm through GitHub Actions OIDC trusted publishing

## VERSION 3.5.0 - 2026-08-25
- feat: add COF network data support — new fields on `commonTypes.ts` and payment `create/types.ts`

## VERSION 3.4.0 - 2026-08-11
- feat(order): add Automatic Payments example — two-step recurring flow ([#454](https://github.com/mercadopago/sdk-nodejs/pull/454))
- feat(order): add missing typed fields to `CreateOrderRequest` and related interfaces ([#454](https://github.com/mercadopago/sdk-nodejs/pull/454))
- feat(order): add `transaction_security` to `OnlineConfigRequest`, fix `mode` values and `callback_url` ([#454](https://github.com/mercadopago/sdk-nodejs/pull/454))
- fix(order): rename `prevTransactionRef` to `previousTransactionReference` in stored credential ([#454](https://github.com/mercadopago/sdk-nodejs/pull/454))
- fix(pagination): support `data` key for Orders v2 API — Pattern C ([#454](https://github.com/mercadopago/sdk-nodejs/pull/454))
- ci: standardize CI/CD workflows ([#465](https://github.com/mercadopago/sdk-nodejs/pull/465))
- ci: add mock-based unit tests ([#465](https://github.com/mercadopago/sdk-nodejs/pull/465))

## VERSION 3.3.0 - 2026-08-04
- feat: SDK ergonomics — typed errors, configurable retry and auto-pagination ([#462](https://github.com/mercadopago/sdk-nodejs/pull/462)). `MercadoPagoError` now has 12 specific subtypes per HTTP status code. Request options gain optional `maxRetries`, `retryOn`, `initialDelayMs`, `maxDelayMs` and `onRetry` callback. New auto-pagination support on search endpoints.
- feat: add missing API methods — `disbursementRefund.list()`, `advancedPayment.update()`, `customerCard.update()`, `payment.update()` ([#461](https://github.com/mercadopago/sdk-nodejs/pull/461))
- feat: add CREDENTIAL_ON_FILE messaging fields to Payment types ([#457](https://github.com/mercadopago/sdk-nodejs/pull/457)): `firstTransaction`, `storage`, `transactionInitiator`, `reference`
- fix: webhook `toleranceSeconds` unit mismatch ([#463](https://github.com/mercadopago/sdk-nodejs/pull/463))
- fix: `constantTimeEquals` `RangeError` on multibyte v1 hash ([#463](https://github.com/mercadopago/sdk-nodejs/pull/463))
- ci: upgrade dev dependencies and migrate to ESLint flat config ([#456](https://github.com/mercadopago/sdk-nodejs/pull/456))
- Bump `actions/setup-node` to `v7.0.0` ([#460](https://github.com/mercadopago/sdk-nodejs/pull/460))
- Bump `actions/checkout` to `v7.0.1` ([#455](https://github.com/mercadopago/sdk-nodejs/pull/455))

## VERSION 3.2.1 - 2026-07-22
- Patch release: dependency updates and bug fixes.

## VERSION 3.2.0 - 2026-06-30
- Order: Checkout PRO support — create online orders and redirect buyers to the Checkout PRO payment flow via `checkout_url`.
- Order: New request types `CreateOrderConfig`, `OnlineConfigRequest`, `PaymentMethodConfigRequest` with full support for redirect URLs (`success_url`, `failure_url`, `pending_url`), `auto_return`, `allowed_user_type`, `available_from`, tracking pixels (Google Ads, Facebook Ads), and interest-free installment ranges.
- Order: Extended `ShipmentRequest` with `mode`, `local_pickup`, `cost`, `free_shipping`, `free_methods`, and full delivery address including `floor` and `apartment`.
- Order: New response fields on `OrderResponse`: `checkout_url`, `client_token`, `currency`.
- Order: Extended `PayerResponse` with `email`, `first_name`, `last_name`, `phone`, `identification`, and `address`.
- Order: New shared types: `Track`, `TrackValues`, `RetriesConfig`, `InstallmentsConfig`, `InstallmentsInterestFreeConfig`.
- Order: `InstallmentsInterestFreeResponse.type` now typed as `'range' | 'list' | 'none'` union.
- CI/CD: `cd.yml` updated to publish pre-release versions (e.g. `-beta.x`) with `--tag beta` automatically.

## VERSION 3.1.0 - 2026-05-27
- AdvancedPayment: marketplace split-payment management — create, get, search, update, capture, cancel, updateReleaseDate (`POST/GET/PUT /v1/advanced_payments`).
- DisbursementRefund: refund management for split payments — listAll, createAll, create (`GET/POST /v1/advanced_payments/{id}/refunds`).
- Chargeback: read-only access to payment dispute records — get, search (`GET /v1/chargebacks`).

## VERSION 3.0.0

 - Bump runtime to minimum Node 18 and Fix dependencies vulns [node-fetch and others]

## VERSION 2.13.0

- Added webhook capability
- Inline comments in codebase
- PSE support in orders

## VERSION 2.12.1

Add search orders

## VERSION 2.9.1
- Fix: Corrected 'plataformId' typo to 'platformId'.

## VERSION 2.9.0
- Task: Update the local project to comply with release 2.8.0
- Task: Update dependencies and validate builds/tests
- Fix: Removed invalid 'aa' field in 'CreateOrderRequest' in 'order/create'

## VERSION 2.8.0

- Add Network-Transaction-ID
- Add `card_number`, `expiration_month` and `expiration_year` fields to Card Token request
- Add `email` to create customer example

## VERSION 2.7.0

- Add Order industry fields
- Fix Identification cycling import

## VERSION 2.6.0

- Add industry data and create a sample of PaymentCreateRequest with industry data fields.

## VERSION 2.5.0

- Add three_d_secure_mode to types.ts

## VERSION 2.4.0

- Feature: Order

## VERSION 2.3.0

- Add `X-Test-Token` header to request options

## VERSION 2.2.0

- Include `network_transaction_data` in `forward_data` in Payment

## VERSION 2.1.1

- Fix `X-Expand-Responde-Nodes` header to request options

## VERSION 2.1.0

- Add `X-Expand-Response-Nodes` header to request options
- Add `X-Card-Validation` header to request options
- Add `X-Meli-Session-Id` header to request options

## VERSION 2.0.15

- Include `reference_id` in Data in Payment Method in Payment
- Include `external_reference_id` in Data in Payment Method in Payment
- Include `external_resource_url` in Data in Payment Method in Payment

## VERSION 2.0.14

- Change application_fee type for number

## VERSION 2.0.13

- Include point of interaction sub type

## VERSION 2.0.12

- Include 3DS MPI Externo fields in Payment

## VERSION 2.0.11

- Include SubMerchant in ForwardData in Payment

## VERSION 2.0.10

- Update braces from 3.0.2 to 3.0.3
- Fix the properties street_number to string
- Include TransactionDetailsRequest in Create Payment

## VERSION 2.0.9

- Add sponsor_id to PaymentCreateRequest

## VERSION 2.0.7

- Add barcode, digitable_line, verification_code to TransactionDetails

## VERSION 2.0.6

- Add transaction_id to TransactionDetails

## VERSION 2.0.5

- Add Point of Interaction to the root and Address to Payer
- Refactoring e2e tests, createCardToken and createEmailTestUser

## VERSION 2.0.4

- Fix payment search types
- Optional returns on payment search

## VERSION 2.0.3

- Hotfix build

## VERSION 2.0.2

- Adjusted user types
- Adjusted user merchant order
- Integration tests added

## VERSION 2.0.1

- Added named export to MercadoPago configuration module
- Modified integration example in readme
- Adjusted PR template
- Adjusted gitflow files

## VERSION 2.0.0

Release SDK Node Mercado Pago V2

- TypeScript Support ⭐️
- Type of all requests and all responses
- Maintained compatibility with Vanilla Javascript

Tests

- More than 90% coverage of unit tests
- Documentation
- Implementation examples from ALL clients
- Technical Documentation
- Melhorias no Readme
- Contribution template

Technical debits

- Code registration
- Removal of vulnerable libraries and without recent updates
- Registration with other Mercado Pago SDKs
- Individual Request configuration for client
