import { ProfileForm } from "@/components/account/profile-form";
import { requireAuthenticatedUser } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data/repository";

export default async function AccountProfilePage() {
  const user = await requireAuthenticatedUser("/register");
  const profile = await getRepository().getProfileByUserId(user.id);

  return (
    <div className="space-y-5">
      <header className="border-b border-neutral-200 pb-4">
        <h1 className="font-editorial text-4xl text-black">პროფილი</h1>
        <p className="mt-2 text-sm text-neutral-600">განაახლე პირადი ინფორმაცია და საკონტაქტო მონაცემები.</p>
      </header>

      <ProfileForm profile={profile} userEmail={user.email ?? ""} />
    </div>
  );
}
