-- Manual patch: backfill paid_at for already-paid orders.
-- Optional for legacy databases only.

UPDATE public.orders
SET paid_at = COALESCE(paid_at, created_at)
WHERE status = 'paid'
  AND paid_at IS NULL;
