# LOCAL_DEV

## 1) Install
```bash
npm install
```

## 2) Configure env
Copy `.env.example` to `.env.local` and set values.

Minimum setup (Supabase is required):
```env
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_GA_MEASUREMENT_ID=
DATA_PROVIDER=supabase
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
NEXT_PUBLIC_RECAPTCHA_SITE_KEY=...
RECAPTCHA_SECRET_KEY=...
ADMIN_EMAILS=admin@example.com
UNIPAY_MOCK_MODE=true
REVALIDATE_SECRET=change-me
UNIPAY_MERCHANT_ID=
UNIPAY_SECRET_KEY=
UNIPAY_API_BASE_URL=https://apiv2.unipay.com
UNIPAY_NOTIFY_URL=https://qey.ge/api/webhooks/unipay
UNIPAY_REDIRECT_URL=https://qey.ge/checkout/success
```

If you need real UniPAY checkout outside mock mode during local testing, override the last two URLs with your reachable callback and success URLs.

## 3) Run app
```bash
npm run dev
```

Open: `http://localhost:3000`

## 4) Apply DB SQL
1. Run `supabase/migrations/202602280001_init.sql`
2. Run `supabase/seed.sql` (categories are required; products are optional)

## 5) Optional cleanup
To remove all products (keep categories):
```bash
npm run db:clear-products
```

## 6) Quality gates
```bash
npm run typecheck
npm run lint
```

## 7) Google OAuth setup (Supabase)
In Supabase Dashboard:
1. Authentication -> Providers -> Google -> Enable.
2. Add redirect URL for local:
   - `http://localhost:3000/auth/callback`
3. Add redirect URL for production:
   - `https://YOUR_DOMAIN/auth/callback`

## Notes
- Cart and wishlist state are stored in browser `localStorage`.
- Admin access is based on Supabase auth + `ADMIN_EMAILS`/`profiles.role`.
