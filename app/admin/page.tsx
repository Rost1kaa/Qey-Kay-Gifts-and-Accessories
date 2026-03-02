import { AdminCategoryManager } from "@/components/admin/admin-category-manager";
import { AdminProductManager } from "@/components/admin/admin-product-manager";
import { AppLink } from "@/components/ui/AppLink";
import { canAccessAdminPage } from "@/lib/auth/admin";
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

export default async function AdminPage() {
  const allowed = await canAccessAdminPage();

  if (!allowed) {
    return (
      <div className="border border-red-200 bg-red-50 p-8">
        <h1 className="text-3xl text-red-900">403 - მხოლოდ ადმინისტრატორისთვის</h1>
        <p className="mt-2 text-red-800/80">ამ გვერდისთვის საჭიროა ადმინისტრატორის როლი.</p>
      </div>
    );
  }

  const repository = getRepository();
  const [categories, products, recentOrders] = await Promise.all([
    repository.getCategories(),
    repository.listProducts({ sort: "newest" }),
    repository.listRecentOrders(8),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ececec] pb-5">
        <h1 className="font-editorial text-5xl text-[#111111]">ადმინისტრატორის პანელი</h1>
        <AppLink href="/admin/monitoring" variant="outline" tone="light"  className="uppercase tracking-[0.12em]">
          მონიტორინგი
        </AppLink>
      </div>

      <section className="border border-[#ececec] bg-white p-6">
        <h2 className="font-editorial text-3xl text-[#111111]">შეკვეთები</h2>
        <div className="mt-4 space-y-2">
          {recentOrders.length === 0 ? <p className="text-sm text-[#555555]">შეკვეთები არ არის.</p> : null}
          {recentOrders.map((order) => (
            <div
              key={order.id}
              className="flex flex-wrap items-center justify-between gap-2 border border-[#efefef] px-3 py-2 text-sm"
            >
              <span className="font-medium text-[#111111]">#{order.id.slice(0, 8)}</span>
              <span className="text-[#111111]">{formatGel(Number(order.total_gel))}</span>
              <span className="border border-black px-2 py-1 text-[11px] uppercase tracking-[0.12em] text-black">
                {orderStatusLabel(order.status)}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-editorial text-3xl text-[#111111]">კატეგორიების მართვა</h2>
        <AdminCategoryManager initialCategories={categories} />
      </section>

      <section className="space-y-4">
        <h2 className="font-editorial text-3xl text-[#111111]">პროდუქტების მართვა</h2>
        <AdminProductManager categories={categories} initialProducts={products} />
      </section>
    </div>
  );
}

