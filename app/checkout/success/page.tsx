import { CartSuccessCleanup } from "@/components/cart/cart-success-cleanup";
import { getRepository } from "@/lib/data/repository";
import { AppLink } from "@/components/ui/AppLink";

interface CheckoutSuccessPageProps {
  searchParams: Promise<{ orderId?: string; order_id?: string; invoice_id?: string; source?: string }>;
}

export default async function CheckoutSuccessPage({ searchParams }: CheckoutSuccessPageProps) {
  const params = await searchParams;
  const orderId = params.orderId ?? params.order_id ?? "-";
  const order =
    orderId !== "-"
      ? await getRepository()
          .getOrderById(orderId)
          .catch(() => null)
      : null;
  const shouldClearCart = Boolean(order && (order.status === "paid" || order.paid_at));

  return (
    <div className="border border-neutral-200 bg-white p-10">
      {shouldClearCart && order ? <CartSuccessCleanup productIds={order.items.map((item) => item.product_id)} /> : null}
      <h1 className="font-editorial text-5xl text-black">გადახდის გვერდიდან დაბრუნება</h1>
      <p className="mt-4 text-sm text-neutral-600">
        შეკვეთა: {orderId} | ინვოისი: {params.invoice_id ?? "-"}
      </p>
      <p className="mt-3 text-sm text-neutral-600">
        საბოლოო გადახდის სტატუსი დადასტურდება სერვერზე. შეკვეთის მიწოდების სტატუსს იხილავ ანგარიშის გვერდზე.
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        <AppLink href="/account/orders" variant="pill" tone="light" className="uppercase tracking-[0.12em]">
          ჩემი შეკვეთები
        </AppLink>
        <AppLink href="/" variant="outline" tone="light" className="uppercase tracking-[0.12em]">
          მთავარზე დაბრუნება
        </AppLink>
      </div>
    </div>
  );
}
