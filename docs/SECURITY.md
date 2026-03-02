# SECURITY

## Practical Checklist

## Secrets & Config
- [x] Secrets in environment variables only (`SUPABASE_SERVICE_ROLE_KEY`, UniPAY secrets)
- [x] `.env.example` provided, `.env*` ignored from git
- [x] Revalidation endpoint requires secret token

## Auth & Authorization
- [x] Supabase Auth integration (server/browser clients)
- [x] Admin guard for admin pages and admin APIs
- [x] Owner-only access model for orders in DB policies

## Data Protection
- [x] RLS enabled on all critical tables
- [x] Public read restricted to catalog tables only
- [x] Payment events isolated (admin/service-role operations)

## Payment Safety
- [x] Orders start as `pending_payment`
- [x] No payment finalization from redirect page
- [x] Verified webhook required for final status
- [x] Webhook signature verification and rate limit
- [x] Idempotency via unique `payment_events.event_id`

## Input Validation
- [x] Zod validation for checkout, revalidation, auth, admin payloads
- [x] Server-side cart re-price and stock validation

## Caching/Invalidation
- [x] On-demand ISR only (no timed revalidate)
- [x] Tag/path revalidation after admin mutations

## HTTP/App Hardening
- [x] Security headers in Next config (X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy)
- [x] Middleware session refresh path

## Logging/Monitoring
- [x] Payment events audit table
- [x] Error log table (`app_logs`)
- [x] Admin monitoring surfaces recent errors/payment events/traffic

## Backups & Recovery (Ops)
- [ ] Configure automated Postgres backups in Supabase project settings
- [ ] Test restore process quarterly
- [ ] Rotate API/payment secrets on schedule and after incidents

## Additional Recommendations
1. Add WAF or edge rate limiting in front of webhook and admin APIs.
2. Add Sentry (or equivalent) for stack traces and release health.
3. Add CSP header with strict script/style/img policies once third-party scripts are finalized.
4. Use separate Supabase projects/keys for dev/staging/prod.
