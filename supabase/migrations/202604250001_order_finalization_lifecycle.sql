-- Backend-only order payment finalization fields.
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'pending_payment',
  ADD COLUMN IF NOT EXISTS payment_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS inventory_deducted_at timestamptz,
  ADD COLUMN IF NOT EXISTS invoice_number text,
  ADD COLUMN IF NOT EXISTS invoice_url text,
  ADD COLUMN IF NOT EXISTS invoice_generated_at timestamptz,
  ADD COLUMN IF NOT EXISTS email_status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS email_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS email_error text;

UPDATE public.orders
SET payment_status = CASE
  WHEN status IN ('paid', 'shipped', 'delivered') OR paid_at IS NOT NULL THEN 'paid'
  WHEN status = 'failed' THEN 'failed'
  WHEN status = 'canceled' THEN 'canceled'
  ELSE 'pending_payment'
END
WHERE payment_status IS NULL
  OR payment_status = 'pending_payment';

UPDATE public.orders
SET inventory_deducted_at = COALESCE(inventory_deducted_at, paid_at, created_at)
WHERE inventory_deducted_at IS NULL
  AND (status IN ('paid', 'shipped', 'delivered') OR paid_at IS NOT NULL);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'orders_payment_status_check'
      AND conrelid = 'public.orders'::regclass
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_payment_status_check
      CHECK (payment_status IN ('pending_payment', 'paid', 'failed', 'canceled'));
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'orders_email_status_check'
      AND conrelid = 'public.orders'::regclass
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_email_status_check
      CHECK (email_status IN ('pending', 'sending', 'sent', 'skipped', 'failed'));
  END IF;
END
$$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_invoice_number_unique
  ON public.orders(invoice_number)
  WHERE invoice_number IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_orders_payment_status
  ON public.orders(payment_status);

CREATE INDEX IF NOT EXISTS idx_orders_inventory_deducted_at
  ON public.orders(inventory_deducted_at);
