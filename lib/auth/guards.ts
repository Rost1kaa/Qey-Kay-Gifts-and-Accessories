import { redirect } from "next/navigation";

import { getCurrentUser, type CurrentUser } from "@/lib/auth/session";
import { getRepository } from "@/lib/data/repository";

export async function requireAuthenticatedUser(redirectTo = "/register"): Promise<CurrentUser> {
  const user = await getCurrentUser();

  if (!user) {
    redirect(redirectTo);
  }

  return user;
}

export async function requireAdminUser(redirectTo = "/"): Promise<CurrentUser> {
  const user = await getCurrentUser();

  if (!user) {
    redirect(redirectTo);
  }

  const role = await getRepository().getUserRole(user.id, user.email);
  if (role !== "admin") {
    redirect(redirectTo);
  }

  return user;
}
