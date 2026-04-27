-- Migration: Add payment tracking, inventory deduction guard, invoice, and email status columns to orders
-- Date: 2026-04-27
-- Safe: fully idempotent — uses ADD COLUMN IF NOT EXISTS, conditional constraints, CREATE INDEX IF NOT EXISTS

BEGIN;

-- ─── 1. ADD NEW COLUMNS ───────────────────────────────────────────────────────

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS payment_status     text        NOT NULL DEFAULT 'pending_payment',
  ADD COLUMN IF NOT EXISTS payment_metadata   jsonb       NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS inventory_deducted_at timestamptz,
  ADD COLUMN IF NOT EXISTS invoice_number     text,
  ADD COLUMN IF NOT EXISTS invoice_url        text,
  ADD COLUMN IF NOT EXISTS invoice_generated_at timestamptz,
  ADD COLUMN IF NOT EXISTS email_status       text        NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS email_sent_at      timestamptz,
  ADD COLUMN IF NOT EXISTS email_error        text;

-- ─── 2. NORMALISE payment_status TO MATCH EXISTING status ENUM ───────────────
-- Cast enum::text to avoid operator errors on enum comparison

UPDATE public.orders
SET payment_status = CASE
    WHEN status::text = 'paid'     THEN 'paid'
    WHEN status::text = 'failed'   THEN 'failed'
    WHEN status::text = 'canceled' THEN 'canceled'
    ELSE 'pending_payment'
  END
WHERE payment_status NOT IN ('pending_payment', 'paid', 'failed', 'canceled');

-- ─── 3. ADD payment_status CHECK CONSTRAINT (conditional) ────────────────────

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'orders_payment_status_check'
      AND conrelid = 'public.orders'::regclass
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_payment_status_check
      CHECK (payment_status IN ('pending_payment', 'paid', 'failed', 'canceled'));
  END IF;
END
$$;

-- ─── 4. NORMALISE email_status ────────────────────────────────────────────────

UPDATE public.orders
SET email_status = 'pending'
WHERE email_status NOT IN ('pending', 'sending', 'sent', 'skipped', 'failed');

-- ─── 5. ADD email_status CHECK CONSTRAINT (conditional) ─────────────────────

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'orders_email_status_check'
      AND conrelid = 'public.orders'::regclass
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_email_status_check
      CHECK (email_status IN ('pending', 'sending', 'sent', 'skipped', 'failed'));
  END IF;
END
$$;

-- ─── 6. BACKFILL inventory_deducted_at FOR ALREADY-PAID ORDERS ───────────────

UPDATE public.orders
SET inventory_deducted_at = paid_at
WHERE paid_at IS NOT NULL
  AND inventory_deducted_at IS NULL
  AND status::text = 'paid';

-- ─── 7. UNIQUE PARTIAL INDEX ON invoice_number (nulls excluded) ──────────────

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_invoice_number
  ON public.orders (invoice_number)
  WHERE invoice_number IS NOT NULL;

-- ─── 8. INDEX ON inventory_deducted_at FOR IDEMPOTENCY CHECKS ────────────────

CREATE INDEX IF NOT EXISTS idx_orders_inventory_deducted_at
  ON public.orders (inventory_deducted_at)
  WHERE inventory_deducted_at IS NOT NULL;

-- ─── 9. INDEX ON payment_status ──────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_orders_payment_status
  ON public.orders (payment_status);

COMMIT;

-- ─── VERIFY ───────────────────────────────────────────────────────────────────
-- Run this after applying the migration to verify all columns are present:
--
-- SELECT column_name, data_type, column_default
-- FROM information_schema.columns
-- WHERE table_schema = 'public'
--   AND table_name   = 'orders'
-- ORDER BY ordinal_position;
