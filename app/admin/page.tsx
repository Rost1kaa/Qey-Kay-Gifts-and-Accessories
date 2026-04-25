import { BarChart3, Boxes, ChartLine, ClipboardList, MessageSquareQuote, Shapes } from "lucide-react";

import { AppLink } from "@/components/ui/AppLink";
import { getRepository } from "@/lib/data/repository";
import { formatGel } from "@/lib/utils";

export default async function AdminDashboardPage() {
  const repository = getRepository();
  const [counters, recentOrders, reviews] = await Promise.all([
    repository.getCounters(),
    repository.listRecentPaidOrders(6),
    repository.listRecentReviews(6),
  ]);

  return (
    <div className="space-y-6">
      <header className="border-b border-neutral-200 pb-4">
        <h1 className="font-editorial text-5xl text-black">ადმინ პანელი</h1>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article className="border border-neutral-200 bg-white p-4 shadow-sm">
          <p className="text-xs uppercase tracking-[0.12em] text-neutral-500">პროდუქტები</p>
          <p className="mt-2 text-3xl font-semibold text-black">{counters.products}</p>
        </article>
        <article className="border border-neutral-200 bg-white p-4 shadow-sm">
          <p className="text-xs uppercase tracking-[0.12em] text-neutral-500">კატეგორიები</p>
          <p className="mt-2 text-3xl font-semibold text-black">{counters.categories}</p>
        </article>
        <article className="border border-neutral-200 bg-white p-4 shadow-sm">
          <p className="text-xs uppercase tracking-[0.12em] text-neutral-500">გადახდილი შეკვეთები</p>
          <p className="mt-2 text-3xl font-semibold text-black">{counters.paidOrders}</p>
        </article>
        <article className="border border-neutral-200 bg-white p-4 shadow-sm">
          <p className="text-xs uppercase tracking-[0.12em] text-neutral-500">შემოსავალი</p>
          <p className="mt-2 text-3xl font-semibold text-black">{formatGel(counters.totalRevenueGel)}</p>
        </article>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <AppLink href="/admin/products" className="flex items-center gap-2 border border-neutral-200 bg-white p-4 hover:bg-neutral-50">
          <Boxes size={16} />
          პროდუქტები
        </AppLink>
        <AppLink href="/admin/categories" className="flex items-center gap-2 border border-neutral-200 bg-white p-4 hover:bg-neutral-50">
          <Shapes size={16} />
          კატეგორიები
        </AppLink>
        <AppLink href="/admin/orders" className="flex items-center gap-2 border border-neutral-200 bg-white p-4 hover:bg-neutral-50">
          <ClipboardList size={16} />
          შეკვეთები
        </AppLink>
        <AppLink href="/admin/reviews" className="flex items-center gap-2 border border-neutral-200 bg-white p-4 hover:bg-neutral-50">
          <MessageSquareQuote size={16} />
          შეფასებები
        </AppLink>
        <AppLink href="/admin/analytics" className="flex items-center gap-2 border border-neutral-200 bg-white p-4 hover:bg-neutral-50">
          <ChartLine size={16} />
          ანალიტიკა
        </AppLink>
        <AppLink href="/admin/monitoring" className="flex items-center gap-2 border border-neutral-200 bg-white p-4 hover:bg-neutral-50">
          <BarChart3 size={16} />
          მონიტორინგი
        </AppLink>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="space-y-3 border border-neutral-200 bg-white p-5 shadow-sm">
          <h2 className="font-editorial text-2xl text-black">ბოლო შეკვეთები</h2>
          {recentOrders.map((order) => (
            <div key={order.id} className="flex items-center justify-between border-b border-neutral-100 pb-2 text-sm last:border-b-0">
              <span className="text-neutral-600">#{order.id.slice(0, 8)}</span>
              <span className="font-medium text-black">{formatGel(Number(order.total_gel))}</span>
            </div>
          ))}
          {recentOrders.length === 0 ? <p className="text-sm text-neutral-500">შეკვეთები არ არის.</p> : null}
        </article>

        <article className="space-y-3 border border-neutral-200 bg-white p-5 shadow-sm">
          <h2 className="font-editorial text-2xl text-black">ბოლო შეფასებები</h2>
          {reviews.map((review) => (
            <div key={review.id} className="border-b border-neutral-100 pb-2 text-sm last:border-b-0">
              <p className="line-clamp-2 text-black">{review.body}</p>
              <p className="mt-1 text-xs text-neutral-500">{review.user_full_name || review.user_email || "უცნობი"}</p>
            </div>
          ))}
          {reviews.length === 0 ? <p className="text-sm text-neutral-500">შეფასებები არ არის.</p> : null}
        </article>
      </section>
    </div>
  );
}
