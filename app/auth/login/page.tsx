import { AuthForm } from "@/components/forms/auth-form";
import { AppLink } from "@/components/ui/AppLink";

export default function LoginPage() {
  return (
    <div className="mx-auto w-full max-w-lg space-y-8">
      <div className="space-y-2 text-center">
        <h1 className="font-editorial text-5xl text-[#111111]">შესვლა</h1>
        <p className="text-sm text-[#555555]">
          შედი პირად კაბინეტში, რომ ნახო შეკვეთები და მართო შენი ინფორმაცია.
        </p>
      </div>

      <AuthForm mode="login" />

      <p className="text-center text-sm text-[#555555]">
        არ გაქვს ანგარიში? <AppLink href="/auth/signup">რეგისტრაცია</AppLink>
      </p>
    </div>
  );
}
