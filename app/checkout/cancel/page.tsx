import { AppLink } from "@/components/ui/AppLink";

interface CheckoutCancelPageProps {
  searchParams: Promise<{ orderId?: string; order_id?: string }>;
}

export default async function CheckoutCancelPage({ searchParams }: CheckoutCancelPageProps) {
  const params = await searchParams;
  const orderId = params.orderId ?? params.order_id ?? "-";

  return (
    <div className="border border-[#e1e1e1] bg-white p-10">
      <h1 className="font-editorial text-5xl text-[#111111]">გადახდა გაუქმდა</h1>
      <p className="mt-4 text-sm text-[#555555]">შეკვეთა: {orderId}</p>
      <div className="mt-7 flex flex-wrap gap-3">
        <AppLink href="/checkout" variant="pill" tone="light" className="uppercase tracking-[0.12em]">
          ხელახლა ცდა
        </AppLink>
        <AppLink href="/cart" variant="outline" tone="light" className="uppercase tracking-[0.12em]">
          კალათაში დაბრუნება
        </AppLink>
      </div>
    </div>
  );
}

