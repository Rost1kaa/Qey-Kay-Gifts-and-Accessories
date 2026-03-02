import { AppLink } from "@/components/ui/AppLink";

interface CheckoutSuccessPageProps {
  searchParams: Promise<{ order_id?: string; invoice_id?: string; source?: string }>;
}

export default async function CheckoutSuccessPage({ searchParams }: CheckoutSuccessPageProps) {
  const params = await searchParams;

  return (
    <div className="border border-[#e1e1e1] bg-white p-10">
      <h1 className="font-editorial text-5xl text-[#111111]">áƒ’áƒáƒ“áƒáƒ®áƒ“áƒ˜áƒ¡ áƒ’áƒ•áƒ”áƒ áƒ“áƒ˜áƒ“áƒáƒœ áƒ“áƒáƒ‘áƒ áƒ£áƒœáƒ”áƒ‘áƒ</h1>
      <p className="mt-4 text-sm text-[#555555]">
        áƒ¨áƒ”áƒ™áƒ•áƒ”áƒ—áƒ: {params.order_id ?? "-"} | áƒ˜áƒœáƒ•áƒáƒ˜áƒ¡áƒ˜: {params.invoice_id ?? "-"}
      </p>
      <p className="mt-3 text-sm text-[#555555]">áƒ¡áƒáƒ‘áƒáƒšáƒáƒ áƒ¡áƒ¢áƒáƒ¢áƒ£áƒ¡áƒ˜ áƒ“áƒáƒ“áƒáƒ¡áƒ¢áƒ£áƒ áƒ“áƒ”áƒ‘áƒ áƒ›áƒ®áƒáƒšáƒáƒ“ UniPAY áƒ•áƒ”áƒ‘áƒ°áƒ£áƒ™áƒ˜áƒ—.</p>
      <div className="mt-7 flex flex-wrap gap-3">
        <AppLink href="/account" variant="pill" tone="light" className="uppercase tracking-[0.12em]">
          áƒ©áƒ”áƒ›áƒ˜ áƒ¨áƒ”áƒ™áƒ•áƒ”áƒ—áƒ”áƒ‘áƒ˜
        </AppLink>
        <AppLink href="/" variant="outline" tone="light" className="uppercase tracking-[0.12em]">
          áƒ›áƒ—áƒáƒ•áƒáƒ áƒ–áƒ” áƒ“áƒáƒ‘áƒ áƒ£áƒœáƒ”áƒ‘áƒ
        </AppLink>
      </div>
    </div>
  );
}

