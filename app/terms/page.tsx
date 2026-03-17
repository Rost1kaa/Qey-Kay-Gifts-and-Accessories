import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ვადები და პირობები",
  description: "ქეის მომსახურების პირობები, მიწოდების ვადები და თანხის დაბრუნების წესი.",
};

export default function TermsPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-3 border-b border-neutral-200 pb-6">
        <h1 className="font-editorial text-5xl text-black">ვადები და პირობები</h1>
        <p className="max-w-3xl text-base text-neutral-600">
          აქ ნახავთ მომსახურების ძირითად პირობებს, მიწოდების ვადებსა და თანხის დაბრუნების წესს.
        </p>
      </div>

      <section className="space-y-6 border border-neutral-200 bg-white p-6 sm:p-8">
        <div className="space-y-2">
          <h2 className="font-editorial text-3xl text-black">მომსახურება</h2>
          <p className="text-base leading-8 text-neutral-600">ვმუშაობთ 24/7.</p>
        </div>

        <div className="space-y-2">
          <h2 className="font-editorial text-3xl text-black">მიწოდება</h2>
          <p className="text-base leading-8 text-neutral-600">
            მიწოდება ხორციელდება ჩვენი პარტნიორი კურიერის საშუალებით 5-7 სამუშაო დღის განმავლობაში.
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="font-editorial text-3xl text-black">თანხის დაბრუნება</h2>
          <p className="text-base leading-8 text-neutral-600">
            თანხის დაბრუნება შესაძლებელია იმ შემთხვევაში, თუ ნივთი დაზიანებულ მდგომარეობაში მივიდა.
          </p>
        </div>
      </section>
    </div>
  );
}
