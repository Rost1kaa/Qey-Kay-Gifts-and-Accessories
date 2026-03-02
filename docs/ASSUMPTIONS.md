# ASSUMPTIONS

## Environment
- Project targets Node.js 20+ and npm.
- Catalog data is Supabase-only (`DATA_PROVIDER=supabase` in production; `auto` allowed only when Supabase env is present).
- If Supabase env variables are missing, app throws a clear configuration error instead of using local/mock catalog data.

## Auth & Admin
- Supabase Auth is the primary auth provider.
- Admin access is derived from `profiles.role = 'admin'` and/or `ADMIN_EMAILS` allowlist.
- Header shows admin icon only for authenticated admin users.

## Catalog
- Categories are expected to exist in DB.
- Products are not auto-seeded by the app.
- Product cleanup can be done with `npm run db:clear-products` (keeps categories).

## Uploads
- Admin image uploads are written to host disk under `public/uploads/yyyy/mm`.
- This is suitable for hosts with persistent disk; not suitable for ephemeral serverless disks.

## Payments
- UniPAY integration uses Hosted Checkout (`/v1.0/invoices`) with OAuth2 token retrieval (`/connect/token`).
- `UNIPAY_MOCK_MODE=true` is kept for local development and affects payment flow only.
- Orders are not marked paid from success redirects; webhook verification is the source of truth.

## Caching/ISR
- Product detail pages are statically generated with `generateStaticParams`.
- No timed revalidation is used.
- Revalidation occurs on-demand via tags/paths after admin mutations.
