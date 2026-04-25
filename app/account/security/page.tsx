import { redirect } from "next/navigation";

import { SecurityForm } from "@/components/account/security-form";
import { requireAuthenticatedUser } from "@/lib/auth/guards";

export default async function AccountSecurityPage() {
  const user = await requireAuthenticatedUser("/register");

  if (!user.email) {
    redirect("/account");
  }

  return (
    <div className="space-y-5">
      <header className="border-b border-neutral-200 pb-4">
        <h1 className="font-editorial text-4xl text-black">უსაფრთხოება</h1>
        <p className="mt-2 text-sm text-neutral-600">განაახლე პაროლი და დაიცავი ანგარიში.</p>
      </header>

      <SecurityForm userEmail={user.email} />
    </div>
  );
}
