import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "კონფიდენციალურობის პოლიტიკა",
  description: "ქეის კონფიდენციალურობის პოლიტიკა.",
};

export default function PrivacyPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-3 border-b border-neutral-200 pb-6">
        <h1 className="font-editorial text-5xl text-black">კონფიდენციალურობის პოლიტიკა</h1>
        <p className="max-w-3xl text-base text-neutral-600">
          აქ მოცემულია ინფორმაცია მომხმარებლის მიერ მოწოდებული მონაცემების გამოყენების შესახებ.
        </p>
      </div>

      <section className="space-y-6 border border-neutral-200 bg-white p-6 sm:p-8">
        <p className="text-base leading-8 text-neutral-600">
          მომხმარებლის მიერ მოწოდებული ინფორმაცია გამოიყენება მხოლოდ შეკვეთის დამუშავებისა და კომუნიკაციისთვის.
        </p>
        <p className="text-base leading-8 text-neutral-600">
          მომხმარებლის მონაცემები არ გადაეცემა მესამე მხარეს, გარდა კანონით გათვალისწინებული შემთხვევებისა.
        </p>
      </section>
    </div>
  );
}
