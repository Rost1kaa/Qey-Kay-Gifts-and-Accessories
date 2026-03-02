import { CheckoutPanel } from "@/components/cart/checkout-panel";

export default function CheckoutPage() {
  return (
    <div className="space-y-8">
      <div className="border-b border-[#ececec] pb-5">
        <h1 className="font-editorial text-5xl text-[#111111]">გადახდა</h1>
      </div>
      <CheckoutPanel />
    </div>
  );
}
