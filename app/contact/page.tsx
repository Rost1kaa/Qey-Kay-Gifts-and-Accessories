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

        <section className="mt-12 rounded-lg border border-neutral-200 bg-white px-6 py-8 text-center shadow-sm sm:px-8">
          <h2 className="font-editorial text-3xl text-black">დაგვიკავშირდით</h2>
          <p className="mt-4 text-lg text-neutral-700">(+995) 599 551 441</p>
        </section>
      </div>
    </div>
  );
}
