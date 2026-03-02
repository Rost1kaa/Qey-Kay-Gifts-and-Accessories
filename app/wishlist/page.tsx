import { Heart } from "lucide-react";

import { AppLink } from "@/components/ui/AppLink";

export default function WishlistPage() {
  return (
    <div className="space-y-8">
      <div className="border-b border-[#ececec] pb-5">
        <h1 className="font-editorial text-5xl text-[#111111]">რჩეულები</h1>
      </div>

      <div className="border border-dashed border-[#d9d9d9] bg-white px-6 py-16 text-center">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center border border-black text-black">
          <Heart size={18} />
        </span>
        <p className="mt-4 text-sm text-[#555555]">რჩეულების სია ამ ეტაპზე ცარიელია.</p>
        <AppLink
          href="/products"
         
          variant="pill" tone="light"
          
          className="mt-6 uppercase tracking-[0.12em]"
        >
          პროდუქტების ნახვა
        </AppLink>
      </div>
    </div>
  );
}

