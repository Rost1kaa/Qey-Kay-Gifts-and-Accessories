import { AdminCategoryManager } from "@/components/admin/admin-category-manager";
import { AdminNav } from "@/components/admin/admin-nav";
import { getRepository } from "@/lib/data/repository";

export default async function AdminCategoriesPage() {
  const categories = await getRepository().getCategories();

  return (
    <div className="space-y-5">
      <header className="space-y-3 border-b border-neutral-200 pb-4">
        <h1 className="font-editorial text-4xl text-black">კატეგორიების მართვა</h1>
        <AdminNav currentPath="/admin/categories" />
      </header>

      <AdminCategoryManager initialCategories={categories} />
    </div>
  );
}
