import { AppLink } from "@/components/ui/AppLink";

export default function NotFound() {
  return (
    <div className="border border-[#ececec] bg-white p-10 text-center">
      <h1 className="font-editorial text-5xl text-[#111111]">გვერდი ვერ მოიძებნა</h1>
      <p className="mt-3 text-sm text-[#555555]">შეამოწმე მისამართი ან დაბრუნდი მთავარ გვერდზე.</p>
      <AppLink href="/" variant="pill" tone="light"  className="mt-6 uppercase tracking-[0.12em]">
        მთავარი
      </AppLink>
    </div>
  );
}

