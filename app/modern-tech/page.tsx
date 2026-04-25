import { AppLink } from "@/components/ui/AppLink";
import { getRepository } from "@/lib/data/repository";
import { formatGel } from "@/lib/utils";

export default async function ModernTechPage() {
  const repository = getRepository();
  const [trending, counters, dailyViews] = await Promise.all([
    repository.listTrendingProducts(5),
    repository.getCounters(),
    repository.listDailyPageViews(7),
  ]);

  return (
    <div className="space-y-8">
      <section className="border border-[#ececec] bg-white p-8">
        <h1 className="font-editorial text-5xl text-[#111111]">ტექნოლოგიები და მონიტორინგი</h1>
        <p className="mt-4 max-w-3xl text-sm leading-8 text-[#555555]">
          პლატფორმა აშენებულია Next.js App Router + TypeScript სტეკზე, Supabase მონაცემთა შრეზე და UniPAY
          ინტეგრაციაზე. პროდუქტის გვერდები გენერირდება SSG-ით და ახლდება მოთხოვნით, ISR მექანიზმით.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="border border-[#ececec] bg-white p-5">
          <p className="text-xs uppercase tracking-[0.12em] text-[#555555]">პროდუქტები</p>
          <p className="mt-2 text-3xl text-[#111111]">{counters.products}</p>
        </div>
        <div className="border border-[#ececec] bg-white p-5">
          <p className="text-xs uppercase tracking-[0.12em] text-[#555555]">კატეგორიები</p>
          <p className="mt-2 text-3xl text-[#111111]">{counters.categories}</p>
        </div>
        <div className="border border-[#ececec] bg-white p-5">
          <p className="text-xs uppercase tracking-[0.12em] text-[#555555]">გადახდილი შეკვეთები</p>
          <p className="mt-2 text-3xl text-[#111111]">{counters.paidOrders}</p>
        </div>
        <div className="border border-[#ececec] bg-white p-5">
          <p className="text-xs uppercase tracking-[0.12em] text-[#555555]">შემოსავალი</p>
          <p className="mt-2 text-3xl text-[#111111]">{formatGel(counters.totalRevenueGel)}</p>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="border border-[#ececec] bg-white p-6">
          <h2 className="font-editorial text-3xl text-[#111111]">ტრენდული პროდუქტები</h2>
          <ul className="mt-4 space-y-2 text-sm text-[#555555]">
            {trending.length === 0 ? <li>ტრენდი მონაცემები ჯერ არ არის.</li> : null}
            {trending.map((item) => (
              <li key={item.productId} className="flex items-center justify-between border border-[#efefef] px-3 py-2">
                <AppLink href={`/products/${item.slug}`} className="font-medium no-underline hover:opacity-70">
                  {item.name_ka}
                </AppLink>
                <span className="text-xs uppercase tracking-[0.12em] text-[#666666]">{item.views} ნახვა</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="border border-[#ececec] bg-white p-6">
          <h2 className="font-editorial text-3xl text-[#111111]">ტრაფიკი (7 დღე)</h2>
          <ul className="mt-4 space-y-2 text-sm text-[#555555]">
            {dailyViews.length === 0 ? <li>ტრაფიკის მონაცემები ჯერ არ არის.</li> : null}
            {dailyViews.map((entry) => (
              <li key={entry.day} className="flex items-center justify-between border border-[#efefef] px-3 py-2">
                <span>{entry.day}</span>
                <span>{entry.views}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border border-black bg-black p-5 text-white">
        <p className="text-xs uppercase tracking-[0.12em] text-white/70">საიტის სტატუსი</p>
        <p className="mt-2 font-editorial text-3xl">მუშაობს გამართულად</p>
      </section>
    </div>
  );
}

