import { AuthForm } from "@/components/forms/auth-form";
import { AppLink } from "@/components/ui/AppLink";

export default function SignupPage() {
  return (
    <div className="mx-auto w-full max-w-lg space-y-8">
      <div className="space-y-2 text-center">
        <h1 className="font-editorial text-5xl text-[#111111]">რეგისტრაცია</h1>
        <p className="text-sm text-[#555555]">
          შექმენი პირადი კაბინეტი, რომ შეკვეთები სწრაფად და უსაფრთხოდ მართო.
        </p>
        <p className="text-sm text-[#555555]">რეგისტრაციისთვის აუცილებელია: სახელი და გვარი, მისამართი, იმეილი.</p>
      </div>

      <AuthForm mode="signup" />

      <p className="text-center text-sm text-[#555555]">
        უკვე გაქვს ანგარიში? <AppLink href="/auth/login">შესვლა</AppLink>
      </p>
    </div>
  );
}
