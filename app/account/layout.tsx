import { AccountSessionBoundary } from "@/components/account/account-session-boundary";
import { AccountSidebar } from "@/components/account/account-sidebar";
import { requireAuthenticatedUser } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data/repository";

function initialsFromLabel(label: string) {
  const parts = label.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "U";
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAuthenticatedUser("/register");
  const profile = await getRepository().getProfileByUserId(user.id);

  const label = profile?.full_name || user.email || "მომხმარებელი";
  const initials = initialsFromLabel(label);

  return (
    <AccountSessionBoundary>
      <div className="grid gap-6 md:grid-cols-[280px_1fr]">
        <AccountSidebar userLabel={label} userInitials={initials} />
        <section className="space-y-6">{children}</section>
      </div>
    </AccountSessionBoundary>
  );
}
