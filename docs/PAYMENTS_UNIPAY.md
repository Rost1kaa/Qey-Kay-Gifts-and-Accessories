# PAYMENTS_UNIPAY

## Integration Model
Hosted Checkout with server-side invoice creation.

Flow:
1. Client calls `POST /api/checkout/create`.
2. Server validates cart against DB and creates `orders` + `order_items` with `pending_payment`.
3. Server stores customer delivery details on the order:
   - `customer_name`, `customer_phone`
   - `ship_country`, `ship_city`, `ship_address1`, `ship_address2`, `ship_notes`
   - `fulfillment='new'`
4. Server calls UniPAY:
   - `POST /connect/token` (OAuth2 client credentials)
   - `POST /v1.0/invoices` (create checkout invoice)
5. Server stores `invoice_id` in `orders.payment_intent_id`.
6. Client is redirected to `invoice_url` (real mode).
7. Webhook `POST /api/webhooks/unipay` updates final payment status.

## Required Env Vars
```env
UNIPAY_API_BASE_URL=https://sandbox-api.unipayment.io
UNIPAY_CLIENT_ID=...
UNIPAY_CLIENT_SECRET=...
UNIPAY_APP_ID=...
UNIPAY_WEBHOOK_SECRET=...
UNIPAY_PRICE_CURRENCY=GEL
UNIPAY_LANG=ka
UNIPAY_NOTIFY_URL=http://localhost:3000/api/webhooks/unipay
UNIPAY_REDIRECT_URL=http://localhost:3000/checkout/success
UNIPAY_MOCK_MODE=true
```

## Security Controls
- Secrets are server-side only.
- Webhook HMAC verification is required in real mode.
- In `UNIPAY_MOCK_MODE=true`, webhook signature validation is skipped by design.
- Webhook endpoint is rate-limited.
- Idempotency via `payment_events.event_id UNIQUE`.
- Success redirect page does not finalize payment by itself.

## Mock Mode Confirmation
When `UNIPAY_MOCK_MODE=true`:
- Checkout UI creates a real pending order first.
- Then it calls `POST /api/payments/unipay/mock-success` with `{ orderId }`.
- Backend validates order ownership (or admin access), then sets:
  - `orders.status='paid'`
  - `orders.paid_at=now()`
  - `orders.fulfillment='packing'`

## Webhook Signature
Implemented from UniPAY IPN signature pattern:
- Remove `signature` field
- Sort keys ascending
- Join values by `&`
- Compute `HMAC-SHA256(secret)`
- Constant-time compare with provided signature (`hmac_signature` or `x-unipayment-signature`)

## Fulfillment Transition
- Payment success (webhook or mock-success): fulfillment auto moves to `packing`.
- Admin can change fulfillment to:
  - `new`
  - `packing`
  - `shipped`
  - `delivered`
  - `canceled`

## Sources
- UniPayment API guide: https://help.unipayment.io/api-integration
- OAuth/token + invoice request shape: https://github.com/UniCryptoLab/UniPaymentClient.Node/wiki
- IPN signature reference: https://help.unipayment.io/api-integration/ipn

