import { canAccessAdminPage } from "@/lib/auth/admin";
import { getRepository } from "@/lib/data/repository";

export default async function AdminMonitoringPage() {
  const allowed = await canAccessAdminPage();

  if (!allowed) {
    return (
      <div className="border border-red-200 bg-red-50 p-8">
        <h1 className="text-3xl text-red-900">403 - მხოლოდ ადმინისტრატორისთვის</h1>
      </div>
    );
  }

  const repository = getRepository();
  const [dailyViews, recentPayments, recentErrors] = await Promise.all([
    repository.listDailyPageViews(14),
    repository.listRecentPaymentEvents(20),
    repository.listRecentErrors(20),
  ]);

  return (
    <div className="space-y-8">
      <h1 className="font-editorial text-5xl text-[#111111]">ადმინისტრატორის მონიტორინგი</h1>

      <section className="border border-[#ececec] bg-white p-6">
        <h2 className="font-editorial text-3xl text-[#111111]">ტრაფიკი (ბოლო 14 დღე)</h2>
        <div className="mt-4 space-y-2 text-sm text-[#555555]">
          {dailyViews.length === 0 ? <p>ტრაფიკის მონაცემები არ არის.</p> : null}
          {dailyViews.map((entry) => (
            <div key={entry.day} className="flex items-center justify-between border border-[#efefef] px-3 py-2">
              <span>{entry.day}</span>
              <span>{entry.views}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="border border-[#ececec] bg-white p-6">
        <h2 className="font-editorial text-3xl text-[#111111]">ბოლო გადახდის მოვლენები</h2>
        <div className="mt-4 space-y-2 text-sm text-[#555555]">
          {recentPayments.length === 0 ? <p>გადახდის მოვლენები არ არის.</p> : null}
          {recentPayments.map((event) => (
            <div key={event.id} className="border border-[#efefef] px-3 py-2">
              <p className="font-medium text-[#111111]">{event.event_id}</p>
              <p className="text-xs text-[#666666]">{event.created_at}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border border-[#ececec] bg-white p-6">
        <h2 className="font-editorial text-3xl text-[#111111]">ბოლო შეცდომები</h2>
        <div className="mt-4 space-y-2 text-sm text-[#555555]">
          {recentErrors.length === 0 ? <p className="text-emerald-700">ბოლო პერიოდში შეცდომა არ დაფიქსირდა.</p> : null}
          {recentErrors.map((error) => (
            <div key={error.id} className="border border-red-100 bg-red-50/60 px-3 py-2">
              <p className="font-medium text-red-900">{error.message}</p>
              <p className="text-xs text-red-700/80">{error.created_at}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
