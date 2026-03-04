import { AdminNav } from "@/components/admin/admin-nav";
import { AdminOrdersManager } from "@/components/admin/admin-orders-manager";
import { AppLink } from "@/components/ui/AppLink";
import { getRepository } from "@/lib/data/repository";

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ orderId?: string }> }) {
  const params = await searchParams;
  const highlightId = params.orderId;
  const orders = await getRepository().listRecentOrders(120);

  return (
    <div className="space-y-5">
      <header className="space-y-3 border-b border-neutral-200 pb-4">
        <h1 className="font-editorial text-4xl text-black">შეკვეთები</h1>
        <AdminNav currentPath="/admin/orders" />
      </header>

      <AdminOrdersManager initialOrders={orders} highlightId={highlightId} />

      <AppLink href="/admin" variant="outline" tone="light">
        უკან დაბრუნება
      </AppLink>
    </div>
  );
}

