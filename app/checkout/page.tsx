import { CheckoutPanel } from "@/components/cart/checkout-panel";
import { requireAuthenticatedUser } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data/repository";

export default async function CheckoutPage() {
  const user = await requireAuthenticatedUser("/register");
  const profile = await getRepository().getProfileByUserId(user.id);

  return (
    <div className="space-y-8">
      <div className="border-b border-[#ececec] pb-5">
        <h1 className="font-editorial text-5xl text-[#111111]">გადახდა</h1>
      </div>

      <CheckoutPanel
        initialCustomer={{
          full_name: profile?.full_name ?? null,
          phone: profile?.phone ?? null,
        }}
      />
    </div>
  );
}

