import { AdminStaticPagesManager } from "@/components/admin/admin-static-pages-manager";
import { AdminNav } from "@/components/admin/admin-nav";
import { getRepository } from "@/lib/data/repository";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function AdminPagesPage() {
  const pages = await getRepository().listStaticPages();

  return (
    <div className="space-y-5">
      <header className="space-y-3 border-b border-neutral-200 pb-4">
        <h1 className="font-editorial text-4xl text-black">გვერდების მართვა</h1>
        <p className="max-w-2xl text-sm text-neutral-600">
          აქ შეგიძლიათ მართოთ საინფორმაციო გვერდების სათაური, ტექსტი და საჯარო მისამართი, ასევე საჭიროების შემთხვევაში
          წაშალოთ შენახული ვერსია და დაბრუნდეთ საწყის ტექსტზე.
        </p>
        <AdminNav currentPath="/admin/pages" />
      </header>

      <AdminStaticPagesManager initialPages={pages} />
    </div>
  );
}
