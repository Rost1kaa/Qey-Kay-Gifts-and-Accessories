-- Payment finalization metadata. UniPay webhook remains the single source of truth for paid orders.

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS payment_metadata jsonb,
  ADD COLUMN IF NOT EXISTS inventory_deducted_at timestamptz,
  ADD COLUMN IF NOT EXISTS invoice_number text,
  ADD COLUMN IF NOT EXISTS invoice_url text,
  ADD COLUMN IF NOT EXISTS invoice_pdf_key text,
  ADD COLUMN IF NOT EXISTS email_status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS email_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS email_error text;

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_invoice_number_unique
  ON public.orders(invoice_number)
  WHERE invoice_number IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON public.orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_inventory_deducted_at ON public.orders(inventory_deducted_at);

UPDATE public.orders
SET payment_status = CASE
  WHEN status = 'paid' THEN 'paid'
  WHEN status = 'failed' THEN 'failed'
  ELSE 'pending'
END
WHERE payment_status IS NULL OR payment_status = 'pending';

UPDATE public.orders
SET inventory_deducted_at = COALESCE(inventory_deducted_at, paid_at)
WHERE status = 'paid'
  AND paid_at IS NOT NULL
  AND inventory_deducted_at IS NULL;
