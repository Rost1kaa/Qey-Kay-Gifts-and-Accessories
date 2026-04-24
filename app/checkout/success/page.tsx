import { CheckoutSuccessStatus } from "@/components/cart/checkout-success-status";

interface CheckoutSuccessPageProps {
  searchParams: Promise<{
    orderId?: string;
    order_id?: string;
    invoice_id?: string;
    source?: string;
    status?: string;
    paymentId?: string;
    payment_id?: string;
  }>;
}

function normalizeParam(value: string | undefined) {
  if (!value) {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export default async function CheckoutSuccessPage({ searchParams }: CheckoutSuccessPageProps) {
  const params = await searchParams;

  const orderId = normalizeParam(params.orderId) ?? normalizeParam(params.order_id);
  const invoiceId = normalizeParam(params.invoice_id);
  const source = normalizeParam(params.source);
  const statusHint = normalizeParam(params.status);
  const paymentId = normalizeParam(params.paymentId) ?? normalizeParam(params.payment_id);

  return (
    <CheckoutSuccessStatus
      initialOrderId={orderId}
      invoiceId={invoiceId}
      paymentId={paymentId}
      source={source}
      statusHint={statusHint}
    />
  );
}
