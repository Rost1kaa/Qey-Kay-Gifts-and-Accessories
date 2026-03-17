import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ხშირად დასმული კითხვები",
  description: "ქეის ხშირად დასმული კითხვები.",
};

const faqItems = [
  {
    question: "როგორ შევიძინო პროდუქტი?",
    answer: "შეარჩიეთ სასურველი ნივთი, დაამატეთ კალათაში და მიჰყევით შეკვეთის დასრულების ეტაპებს.",
  },
  {
    question: "როგორ დაგიკავშირდეთ?",
    answer: "დაგვიკავშირდით footer-ის კონტაქტის სექციაში მითითებულ ნომერზე და ელფოსტაზე.",
  },
  {
    question: "რომელ დღეებში მუშაობთ?",
    answer: "ვმუშაობთ 24/7.",
  },
  {
    question: "რამდენ ხანში მივიღებ შეკვეთას?",
    answer: "შეკვეთის მიწოდების საშუალო ვადაა 5-7 სამუშაო დღე.",
  },
  {
    question: "როგორია მიწოდების პირობები?",
    answer: "მიწოდება ხორციელდება ჩვენი პარტნიორი კურიერის საშუალებით 5-7 სამუშაო დღის განმავლობაში.",
  },
  {
    question: "შესაძლებელია დაბრუნება?",
    answer: "თანხის დაბრუნება შესაძლებელია იმ შემთხვევაში, თუ ნივთი დაზიანებულ მდგომარეობაში მივიდა.",
  },
] as const;

export default function FaqPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-3 border-b border-neutral-200 pb-6">
        <h1 className="font-editorial text-5xl text-black">ხშირად დასმული კითხვები</h1>
        <p className="max-w-3xl text-base text-neutral-600">
          აქ ნახავთ ყველაზე მნიშვნელოვან ინფორმაციას შეკვეთის, მიწოდებისა და დაბრუნების პირობების შესახებ.
        </p>
      </div>

      <section className="space-y-4">
        {faqItems.map((item) => (
          <article key={item.question} className="border border-neutral-200 bg-white p-6 sm:p-8">
            <h2 className="font-editorial text-3xl text-black">{item.question}</h2>
            <p className="mt-3 text-base leading-8 text-neutral-600">{item.answer}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
