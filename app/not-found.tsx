import { AppLink } from "@/components/ui/AppLink";

export default function NotFound() {
  return (
    <div className="space-y-4 border border-neutral-200 bg-white p-10 text-center">
      <h1 className="font-editorial text-5xl text-black">გვერდი ვერ მოიძებნა</h1>
      <p className="mx-auto max-w-xl text-sm text-neutral-600">
        შეამოწმე მისამართი ან დაბრუნდი მთავარ გვერდზე.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <AppLink href="/" variant="pill" tone="light">
          მთავარი
        </AppLink>
        <AppLink href="/products" variant="outline" tone="light">
          პროდუქტები
        </AppLink>
      </div>
    </div>
  );
}
