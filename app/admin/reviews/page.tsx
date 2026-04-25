import { AdminNav } from "@/components/admin/admin-nav";
import { AdminReviewsManager } from "@/components/reviews/admin-reviews-manager";
import { getRepository } from "@/lib/data/repository";

export default async function AdminReviewsPage() {
  const reviews = await getRepository().listRecentReviews(200);

  return (
    <div className="space-y-5">
      <header className="space-y-3 border-b border-neutral-200 pb-4">
        <h1 className="font-editorial text-4xl text-black">შეფასებების მოდერაცია</h1>
        <AdminNav currentPath="/admin/reviews" />
      </header>

      <AdminReviewsManager initialReviews={reviews} />
    </div>
  );
}
