import { AppLink } from "@/components/ui/AppLink";
import { getCurrentUser } from "@/lib/auth/session";
import { getRepository } from "@/lib/data/repository";
import { formatGel } from "@/lib/utils";

const statusLabelMap: Record<string, string> = {
  pending_payment: "მოლოდინში",
  paid: "გადახდილი",
  failed: "წარუმატებელი",
  canceled: "გაუქმებული",
};

function orderStatusLabel(status: string) {
  return statusLabelMap[status] ?? status;
}

export default async function DashboardPage() {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return (
      <div className="border border-[#ececec] bg-white p-10">
        <h1 className="font-editorial text-5xl text-[#111111]">კაბინეტი</h1>
        <p className="mt-4 text-sm text-[#555555]">ამ გვერდის სანახავად გაიარე ავტორიზაცია.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <AppLink href="/auth/login" variant="pill" tone="light" className="uppercase tracking-[0.12em]">
            შესვლა
          </AppLink>
          <AppLink href="/auth/signup" variant="outline" tone="light" className="uppercase tracking-[0.12em]">
            რეგისტრაცია
          </AppLink>
        </div>
      </div>
    );
  }

  const orders = await getRepository().listOrdersByUser(currentUser.id);

  return (
    <div className="space-y-8">
      <div className="border-b border-[#ececec] pb-5">
        <h1 className="font-editorial text-5xl text-[#111111]">პირადი კაბინეტი</h1>
        <p className="mt-2 text-sm text-[#555555]">{currentUser.email}</p>
      </div>

      {orders.length === 0 ? (
        <div className="border border-dashed border-[#d8d8d8] bg-white p-10 text-sm text-[#555555]">
          შეკვეთები ჯერ არ გაქვს.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <article key={order.id} className="border border-[#ececec] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-[#555555]">შეკვეთა #{order.id.slice(0, 8)}</p>
                <p className="border border-black px-3 py-1 text-[11px] uppercase tracking-[0.12em] text-black">
                  {orderStatusLabel(order.status)}
                </p>
              </div>
              <p className="mt-3 text-lg font-semibold text-[#111111]">ჯამი: {formatGel(Number(order.total_gel))}</p>
              <ul className="mt-3 space-y-1 text-sm text-[#555555]">
                {order.items.map((item) => (
                  <li key={item.id}>
                    {item.product.name_ka} x {item.qty}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

