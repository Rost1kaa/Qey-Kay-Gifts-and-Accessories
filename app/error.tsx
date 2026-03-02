"use client";

import { Button } from "@/components/ui/button";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: ErrorPageProps) {
  const isSupabaseConfigError = error.message.includes("Supabase configuration missing");

  if (isSupabaseConfigError) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 border border-red-200 bg-red-50 p-8">
        <h1 className="font-editorial text-4xl text-red-900">Supabase კონფიგურაცია ვერ მოიძებნა</h1>
        <p className="text-sm text-red-900/80">
          აპი მუშაობს მხოლოდ Supabase რეჟიმში. შეამოწმე `.env.local` და მიუთითე აუცილებელი გასაღებები.
        </p>
        <p className="text-sm font-medium text-red-900">{error.message}</p>
        {error.digest ? <p className="text-xs text-red-800/80">Digest: {error.digest}</p> : null}
        <Button type="button" variant="outline-light" onClick={reset}>
          ხელახლა ცდა
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4 border border-red-200 bg-red-50 p-8">
      <h1 className="font-editorial text-4xl text-red-900">შეცდომა</h1>
      <p className="text-sm text-red-900/80">დაფიქსირდა მოულოდნელი შეცდომა. სცადე გვერდის თავიდან ჩატვირთვა.</p>
      {error.digest ? <p className="text-xs text-red-800/80">Digest: {error.digest}</p> : null}
      <Button type="button" variant="outline-light" onClick={reset}>
        ხელახლა ცდა
      </Button>
    </div>
  );
}
