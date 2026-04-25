import type { Metadata } from "next";

import { ContactForm } from "@/components/forms/contact-form";

export const metadata: Metadata = {
  title: "კონტაქტი",
  description: "ქეის საკონტაქტო გვერდი და შეტყობინების ფორმა.",
};

export default function ContactPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="space-y-10">
        <div className="space-y-3 text-center">
          <h1 className="font-editorial text-5xl text-black">კონტაქტი</h1>
          <p className="mx-auto max-w-xl text-base leading-8 text-neutral-600">
            თუ შეკითხვა გაქვს ან დამატებითი ინფორმაცია გჭირდება, მოგვწერე ქვემოთ მოცემული ფორმით.
          </p>
        </div>

        <section className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm sm:p-8">
          <ContactForm />
        </section>

        <section className="mt-12 text-center">
          <p className="text-sm uppercase tracking-[0.18em] text-neutral-500">ან</p>
          <h2 className="mt-4 font-editorial text-3xl text-black">დაგვიკავშირდით</h2>
          <a
            href="tel:+995599551441"
            className="mt-4 inline-block text-xl text-black transition-colors hover:text-neutral-700 hover:underline"
          >
            (+995) 599 551 441
          </a>
        </section>
      </div>
    </div>
  );
}
