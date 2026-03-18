import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "საგარანტიო პირობები",
  description: "ქეის საგარანტიო და დაბრუნების პირობები.",
};

export default function WarrantyPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-3 border-b border-neutral-200 pb-6">
        <h1 className="font-editorial text-5xl text-black">საგარანტიო პირობები</h1>
        <p className="max-w-3xl text-base text-neutral-600">
          ქვემოთ მოცემულია ქეის საგარანტიო, დაბრუნებისა და მომხმარებლის უფლებებთან დაკავშირებული ძირითადი პირობები.
        </p>
      </div>

      <section className="space-y-4 border border-neutral-200 bg-white p-6 sm:p-8">
        <h2 className="font-editorial text-3xl text-black">კომპანიის მონაცემები</h2>
        <p className="text-base leading-8 text-neutral-600">
          საქართველო, ქ. თბილისი, საბურთალოს რაიონი, ჟიული შარტავას ქუჩა, N 24, ბინა 8
        </p>
      </section>
    </div>
  );
}
