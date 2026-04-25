import { AdminNav } from "@/components/admin/admin-nav";
import { getRepository } from "@/lib/data/repository";

export default async function AdminMonitoringPage() {
  const repository = getRepository();
  const [dailyViews, recentPayments, recentErrors] = await Promise.all([
    repository.listDailyPageViews(14),
    repository.listRecentPaymentEvents(20),
    repository.listRecentErrors(20),
  ]);

  return (
    <div className="space-y-6">
      <header className="space-y-3 border-b border-neutral-200 pb-4">
        <h1 className="font-editorial text-4xl text-black">მონიტორინგი</h1>
        <AdminNav currentPath="/admin/monitoring" />
      </header>

      <section className="border border-neutral-200 bg-white p-5 shadow-sm">
        <h2 className="font-editorial text-2xl text-black">ტრაფიკი (ბოლო 14 დღე)</h2>
        <div className="mt-4 space-y-2 text-sm">
          {dailyViews.length === 0 ? <p className="text-neutral-600">მონაცემები არ არის.</p> : null}
          {dailyViews.map((entry) => (
            <div key={entry.day} className="flex items-center justify-between border border-neutral-100 px-3 py-2 text-black">
              <span>{entry.day}</span>
              <span>{entry.views}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="border border-neutral-200 bg-white p-5 shadow-sm">
        <h2 className="font-editorial text-2xl text-black">ბოლო გადახდის მოვლენები</h2>
        <div className="mt-4 space-y-2 text-sm">
          {recentPayments.length === 0 ? <p className="text-neutral-600">გადახდის მოვლენები არ არის.</p> : null}
          {recentPayments.map((event) => (
            <div key={event.id} className="border border-neutral-100 px-3 py-2">
              <p className="font-medium text-black">{event.event_id}</p>
              <p className="text-xs text-neutral-600">{event.created_at}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border border-neutral-200 bg-white p-5 shadow-sm">
        <h2 className="font-editorial text-2xl text-black">ბოლო შეცდომები</h2>
        <div className="mt-4 space-y-2 text-sm">
          {recentErrors.length === 0 ? <p className="text-neutral-600">შეცდომა არ დაფიქსირდა.</p> : null}
          {recentErrors.map((error) => (
            <div key={error.id} className="border border-neutral-100 px-3 py-2">
              <p className="font-medium text-black">{error.message}</p>
              <p className="text-xs text-neutral-600">{error.created_at}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
