import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ჩვენს შესახებ",
  description: "ქეის შესახებ ინფორმაცია და კომპანიის იურიდიული მონაცემები.",
};

export default function AboutPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-3 border-b border-neutral-200 pb-6">
        <h1 className="font-editorial text-5xl text-black">ჩვენს შესახებ</h1>
        <p className="max-w-3xl text-base leading-8 text-neutral-600">
          კომპანია ქეი შეიქმნა 2020 წელს, რადგან გავალამაზოთ ადამიანების ყოველდღიურობა.
        </p>
      </div>

      <section className="space-y-6 border border-neutral-200 bg-white p-6 sm:p-8">
        <h2 className="font-editorial text-3xl text-black">სუბიექტი</h2>

        <div className="space-y-4 text-base leading-8 text-neutral-600">
          <p>
            <span className="text-black">საგარემო სახელი/გვარი:</span> ქეთევან გოგიჩაძე
          </p>
          <p>
            <span className="text-black">სამართლებრივი ფორმა:</span> ინდივიდუალური მეწარმე
          </p>
          <p>
            <span className="text-black">საიდენტიფიკაციო ნომერი:</span> 01017003992
          </p>
          <p>
            <span className="text-black">რეგისტრაციის ნომერი, თარიღი:</span> 08/04/2021
          </p>
          <p>
            <span className="text-black">მარეგისტრირებელი ორგანო:</span> სსიპ საჯარო რეესტრის ეროვნული სააგენტო
          </p>
          <p>
            <span className="text-black">იურიდიული მისამართი:</span> საქართველო, ქ. თბილისი, საბურთალოს რაიონი,
            ყვარლის ქუჩა N 24, ბინა 8
          </p>
        </div>

        <div className="space-y-3 border-t border-neutral-200 pt-6 text-base leading-8 text-neutral-600">
          <p className="text-black">დამატებითი ინფორმაცია:</p>
          <p>
            <span className="text-black">ელ. ფოსტა:</span> qetigogichadze@yahoo.com
          </p>
          <p>დამატებითი ინფორმაციის ნამდვილობაზე პასუხისმგებელია ინფორმაციის მომწოდებელი პირი.</p>
        </div>
      </section>
    </div>
  );
}
