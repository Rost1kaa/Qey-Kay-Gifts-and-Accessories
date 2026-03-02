# PAYMENTS_UNIPAY

## Integration Model
Hosted Checkout with server-side invoice creation.

Flow:
1. Client calls `POST /api/checkout/create`
2. Server validates cart against DB, creates `orders` + `order_items` with `pending_payment`
3. Server calls UniPAY:
   - `POST /connect/token` (OAuth2 client credentials)
   - `POST /v1.0/invoices` (create checkout invoice)
4. Server stores `invoice_id` in `orders.payment_intent_id`
5. Client is redirected to `invoice_url`
6. UniPAY webhook `POST /api/webhooks/unipay` updates final order status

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
- Webhook HMAC verification is mandatory.
- Webhook endpoint is rate-limited.
- Idempotency via `payment_events.event_id UNIQUE`.
- Success redirect page does not finalize payment.

## Webhook Signature
Implemented from UniPAY IPN signature pattern:
- Remove `signature` field
- Sort keys ascending
- Join values by `&`
- Compute `HMAC-SHA256(secret)`
- Constant-time compare with provided signature (`hmac_signature` header supported)

## Local Testing (Mock Mode)
With `UNIPAY_MOCK_MODE=true`:
- `/api/checkout/create` returns a local redirect URL
- Order still uses realistic `pending_payment -> webhook -> paid` transitions

## Local Webhook Simulation
### Manual curl
1. Create order via checkout API
2. Send signed payload to webhook

Pseudo payload example:
```json
{
  "ipn_id": "ipn-1",
  "invoice_id": "<stored invoice_id>",
  "status": "Paid",
  "price_amount": 129,
  "price_currency": "GEL"
}
```

Use the same HMAC algorithm as implemented in [`lib/payments/unipay-signature.ts`](/d:/Projects/Qey-ქეი-საჩუქრები-და-აქსესუარები/lib/payments/unipay-signature.ts).

## Sources
- UniPayment API guide: https://help.unipayment.io/api-integration
- OAuth/token + invoice request shape: https://github.com/UniCryptoLab/UniPaymentClient.Node/wiki
- IPN signature reference: https://help.unipayment.io/api-integration/ipn
