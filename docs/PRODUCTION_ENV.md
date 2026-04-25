# PRODUCTION_ENV

Required keys:

## Core
- `NEXT_PUBLIC_SITE_URL`
- `NEXT_PUBLIC_MEDIA_URL` (e.g. `https://cdn.qey.ge`)
- `NEXT_PUBLIC_GA_MEASUREMENT_ID` (optional, GA4)
- `DATA_PROVIDER` (set to `supabase` for deployment)
- `REVALIDATE_SECRET`

## Supabase
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

## Cloudflare R2
- `R2_ACCOUNT_ID`
- `R2_BUCKET`
- `R2_ACCESS_KEY_ID`
- `R2_SECRET_ACCESS_KEY`

## Admin
- `ADMIN_EMAILS` (comma-separated list)
- `ALLOW_LOCAL_ADMIN=false` (production default)

## Auth/CAPTCHA
- `NEXT_PUBLIC_RECAPTCHA_SITE_KEY`
- `RECAPTCHA_SECRET_KEY`

## Supabase OAuth Redirects
Configure in Supabase Dashboard -> Authentication -> Providers -> Google:
- `https://YOUR_DOMAIN/auth/callback` (production)
- `http://localhost:3000/auth/callback` (local)

## UniPAY
- `UNIPAY_API_BASE_URL` = `https://apiv2.unipay.com`
- `UNIPAY_MERCHANT_ID`
- `UNIPAY_SECRET_KEY`
- `UNIPAY_NOTIFY_URL` = `https://qey.ge/api/webhooks/unipay`
- `UNIPAY_REDIRECT_URL` = `https://qey.ge/checkout/success`
- `UNIPAY_PRICE_CURRENCY`
- `UNIPAY_LANG`
- `UNIPAY_MOCK_MODE=false`

## Notes
- Catalog data is Supabase-only. Missing Supabase keys will fail fast with config error.
- Keep secrets server-only; never expose service role keys to browser.
