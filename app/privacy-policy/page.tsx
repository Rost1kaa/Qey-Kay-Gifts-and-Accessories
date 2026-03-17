import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "კონფიდენციალურობის პოლიტიკა",
  description: "ქეის კონფიდენციალურობის პოლიტიკა.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-3 border-b border-neutral-200 pb-6">
        <h1 className="font-editorial text-5xl text-black">კონფიდენციალურობის პოლიტიკა</h1>
        <p className="max-w-3xl text-base text-neutral-600">
          მომხმარებლის პერსონალური ინფორმაციის გამოყენების ძირითადი წესი.
        </p>
      </div>

      <section className="border border-neutral-200 bg-white p-6 sm:p-8">
        <p className="max-w-3xl text-base leading-8 text-neutral-600">
          მომხმარებლის მიერ მოწოდებული ინფორმაცია გამოიყენება მხოლოდ შეკვეთის დამუშავებისა და კომუნიკაციისთვის.
        </p>
      </section>
    </div>
  );
}
