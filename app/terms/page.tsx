import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "წესები და პირობები",
  description: "ქეის ონლაინ მაღაზიის წესები და პირობები.",
};

export default function TermsPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-3 border-b border-neutral-200 pb-6">
        <h1 className="font-editorial text-5xl text-black">წესები და პირობები</h1>
        <p className="max-w-3xl text-base text-neutral-600">
          გთხოვთ, შეკვეთის გაფორმებამდე გაეცნოთ ონლაინ მაღაზიის ძირითად წესებსა და პირობებს.
        </p>
      </div>

      <section className="space-y-6 border border-neutral-200 bg-white p-6 sm:p-8">
        <div className="space-y-2">
          <h2 className="font-editorial text-3xl text-black">ონლაინ მაღაზიის აღწერა</h2>
          <p className="text-base leading-8 text-neutral-600">
            ქეი შეიქმნა 2020 წელს, რათა ადამიანების ყოველდღიურობა უფრო ლამაზი და განსაკუთრებული გახდეს.
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="font-editorial text-3xl text-black">შეკვეთის პროცესი</h2>
          <p className="text-base leading-8 text-neutral-600">
            მომხმარებელი ირჩევს სასურველ პროდუქტს, ამატებს კალათაში და ასრულებს შეკვეთას ონლაინ ფორმის მეშვეობით.
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="font-editorial text-3xl text-black">მიწოდება</h2>
          <p className="text-base leading-8 text-neutral-600">
            მიწოდება ხორციელდება ჩვენი პარტნიორი კურიერის საშუალებით 5-7 სამუშაო დღის განმავლობაში.
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="font-editorial text-3xl text-black">მომსახურება</h2>
          <p className="text-base leading-8 text-neutral-600">ვმუშაობთ 24/7.</p>
        </div>

        <div className="space-y-2">
          <h2 className="font-editorial text-3xl text-black">პასუხისმგებლობა</h2>
          <p className="text-base leading-8 text-neutral-600">
            ქეი ზრუნავს, რომ პროდუქტის აღწერა და შეკვეთის დამუშავება იყოს ზუსტი და დროული, არსებული პირობების შესაბამისად.
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="font-editorial text-3xl text-black">დაბრუნება</h2>
          <p className="text-base leading-8 text-neutral-600">
            თანხის დაბრუნება შესაძლებელია მხოლოდ იმ შემთხვევაში, თუ ნივთი დაზიანებულ მდგომარეობაში მივიდა.
          </p>
        </div>
      </section>
    </div>
  );
}
