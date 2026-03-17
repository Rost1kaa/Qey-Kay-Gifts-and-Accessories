import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "საგარანტიო პირობები",
  description: "ქეის საგარანტიო პირობები.",
};

export default function WarrantyPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-3 border-b border-neutral-200 pb-6">
        <h1 className="font-editorial text-5xl text-black">საგარანტიო პირობები</h1>
        <p className="max-w-3xl text-base text-neutral-600">
          საგარანტიო მომსახურების პირობები მარტივად და გასაგებად.
        </p>
      </div>

      <section className="space-y-6 border border-neutral-200 bg-white p-6 sm:p-8">
        <p className="text-base leading-8 text-neutral-600">ყველა პროდუქტს აქვს გარანტია.</p>
        <p className="text-base leading-8 text-neutral-600">
          დაზიანების შემთხვევაში შესაძლებელია პროდუქტის შეცვლა ან თანხის დაბრუნება.
        </p>

        <div className="space-y-2">
          <h2 className="font-editorial text-3xl text-black">გარანტია არ ვრცელდება</h2>
          <ul className="space-y-2 text-base leading-8 text-neutral-600">
            <li>მექანიკურ დაზიანებაზე</li>
            <li>არასწორ გამოყენებაზე</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
