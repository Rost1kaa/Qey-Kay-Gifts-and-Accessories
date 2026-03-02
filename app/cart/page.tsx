import { CartTable } from "@/components/cart/cart-table";

export default function CartPage() {
  return (
    <div className="space-y-8">
      <div className="border-b border-[#ececec] pb-5">
        <h1 className="font-editorial text-5xl text-[#111111]">კალათა</h1>
      </div>
      <CartTable />
    </div>
  );
}
