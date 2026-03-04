import { AdminNav } from "@/components/admin/admin-nav";
import { AdminProductManager } from "@/components/admin/admin-product-manager";
import { getRepository } from "@/lib/data/repository";

export default async function AdminProductsPage() {
  const repository = getRepository();
  const [categories, products] = await Promise.all([
    repository.getCategories(),
    repository.listProducts({ sort: "newest" }),
  ]);

  return (
    <div className="space-y-5">
      <header className="space-y-3 border-b border-neutral-200 pb-4">
        <h1 className="font-editorial text-4xl text-black">პროდუქტების მართვა</h1>
        <p className="max-w-2xl text-sm text-neutral-600">
          დაამატე ახალი პროდუქტები და მონიშნე „გამორჩეული არჩევანი (მთავარი გვერდი)“, რომ გამოჩნდეს Home გვერდის შესაბამის
          ბლოკში.
        </p>
        <AdminNav currentPath="/admin/products" />
      </header>

      <AdminProductManager categories={categories} initialProducts={products} />
    </div>
  );
}
