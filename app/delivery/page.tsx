import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "მიწოდება და გადახდა",
  description: "ქეის მიწოდებისა და გადახდის პირობები.",
};

export default function DeliveryPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-3 border-b border-neutral-200 pb-6">
        <h1 className="font-editorial text-5xl text-black">მიწოდება და გადახდა</h1>
        <p className="max-w-3xl text-base text-neutral-600">
          აქ ნახავთ მიწოდებისა და გადახდის ძირითად პირობებს.
        </p>
      </div>

      <section className="space-y-6 border border-neutral-200 bg-white p-6 sm:p-8">
        <div className="space-y-2">
          <h2 className="font-editorial text-3xl text-black">მიწოდება</h2>
          <p className="text-base leading-8 text-neutral-600">მიწოდების საშუალო ვადაა 5-7 სამუშაო დღე.</p>
          <p className="text-base leading-8 text-neutral-600">
            მიწოდება ხორციელდება ჩვენი პარტნიორი კურიერის საშუალებით.
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="font-editorial text-3xl text-black">გადახდის მეთოდები</h2>
          <ul className="space-y-2 text-base leading-8 text-neutral-600">
            <li>ბარათით</li>
            <li>კურიერთან</li>
            <li>გადარიცხვა</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
