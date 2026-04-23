# PAYMENTS_UNIPAY

## Integration Model
Hosted Checkout with server-side `createorder` calls using Merchant ID + Secret Key.

Flow:
1. Client calls `POST /api/checkout/create`.
2. Server validates cart against DB and creates `orders` + `order_items` with `pending_payment`.
3. Server stores customer delivery details on the order:
   - `customer_name`, `customer_phone`
   - `ship_country`, `ship_city`, `ship_address1`, `ship_address2`, `ship_notes`
   - `fulfillment='new'`
4. Server calls UniPAY:
   - `POST /custom/checkout/v1/createorder`
   - Request includes `MerchantID`, `MerchantOrderID`, `OrderPrice`, `OrderCurrency`, `SuccessRedirectUrl`, `CancelRedirectUrl`, `CallBackUrl`
   - Request `Hash` is generated from the request payload + `UNIPAY_SECRET_KEY`
5. Server stores `UnipayOrderHashID` in `orders.payment_intent_id`.
6. Client is redirected to `data.Checkout` (real mode).
7. Webhook `POST /api/webhooks/unipay` verifies `Hash` and updates final payment status.

## Required Env Vars
```env
UNIPAY_API_BASE_URL=https://api.unipayment.io
UNIPAY_MERCHANT_ID=...
UNIPAY_SECRET_KEY=...
UNIPAY_PRICE_CURRENCY=GEL
UNIPAY_LANG=GE
UNIPAY_NOTIFY_URL=http://localhost:3000/api/webhooks/unipay
UNIPAY_REDIRECT_URL=http://localhost:3000/checkout/success
UNIPAY_MOCK_MODE=false
```

## Security Controls
- Secrets are server-side only.
- Webhook SHA256 verification is required in real mode.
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
Implemented from the UniPAY Merchant callback pattern:
- Compute `SHA256(UnipayOrderID + "|" + MerchantOrderID + "|" + Status + "|" + SecretKey)`
- Constant-time compare with `Hash` from the callback payload
- Match orders by `UnipayOrderID` first, with `MerchantOrderID` fallback

## Fulfillment Transition
- Payment success (webhook or mock-success): fulfillment auto moves to `packing`.
- Admin can change fulfillment to:
  - `new`
  - `packing`
  - `shipped`
  - `delivered`
  - `canceled`

## Sources
- UniPAY Merchant checkout docs: https://developers.unipay.com/up-checkout
