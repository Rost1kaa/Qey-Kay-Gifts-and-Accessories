import type { Metadata } from "next";

import { ContactForm } from "@/components/forms/contact-form";

export const metadata: Metadata = {
  title: "კონტაქტი",
  description: "ქეის საკონტაქტო გვერდი და შეტყობინების ფორმა.",
};

export default function ContactPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-3 border-b border-neutral-200 pb-6">
        <h1 className="font-editorial text-5xl text-black">კონტაქტი</h1>
        <p className="max-w-3xl text-base leading-8 text-neutral-600">
          თუ შეკითხვა გაქვს ან დამატებითი ინფორმაცია გჭირდება, მოგვწერე ქვემოთ მოცემული ფორმით.
        </p>
      </div>

      <section className="space-y-6">
        <ContactForm />
        <p className="text-base text-neutral-600">დაგვიკავშირდით: (+995) 599 551 441</p>
      </section>
    </div>
  );
}
