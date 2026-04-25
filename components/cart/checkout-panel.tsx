"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { nanoid } from "nanoid";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { useAuthSession } from "@/components/providers/auth-session-provider";
import { useCart, type CartItem } from "@/components/providers/cart-provider";
import { AppLink } from "@/components/ui/AppLink";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { buildAuthPageHref } from "@/lib/auth/redirect";
import { safeLocalStorageGetItem, safeLocalStorageSetItem } from "@/lib/browser-storage";
import { rememberPendingCheckoutOrderId } from "@/lib/checkout-storage";
import { cn, formatGel } from "@/lib/utils";

const ANON_KEY = "qey_anon_id";
const CHECKOUT_REDIRECT_PATH = "/checkout";

const checkoutFormSchema = z.object({
  full_name: z.string().trim().min(2, "სახელი სავალდებულოა."),
  phone: z
    .string()
    .trim()
    .min(9, "ტელეფონის ნომერი სავალდებულოა.")
    .regex(/^[0-9+()\-\s]+$/, "ტელეფონის ფორმატი არასწორია."),
  country: z.literal("საქართველო"),
  city: z.string().trim().min(2, "ქალაქი სავალდებულოა."),
  address_line1: z.string().trim().min(4, "მისამართი სავალდებულოა."),
  address_line2: z.string().trim().optional(),
  notes: z.string().trim().optional(),
  acceptedRules: z.boolean().refine((value) => value, {
    message: "გთხოვ, დაეთანხმო საიტის წესებს.",
  }),
});

type CheckoutFormValues = z.infer<typeof checkoutFormSchema>;

interface CheckoutPanelProps {
  initialCustomer?: {
    full_name?: string | null;
    phone?: string | null;
    city?: string | null;
    address_line1?: string | null;
    address_line2?: string | null;
    notes?: string | null;
  };
}

interface CheckoutDetailsFormProps extends CheckoutPanelProps {
  checkoutItems: CartItem[];
  checkoutTotal: number;
}

interface CheckoutCreateResponse {
  ok?: boolean;
  error?: string;
  orderId?: string;
  checkoutUrl?: string;
  isMock?: boolean;
}

function getAnonId() {
  const existing = safeLocalStorageGetItem(ANON_KEY);
  if (existing) {
    return existing;
  }

  const generated = nanoid(12);
  safeLocalStorageSetItem(ANON_KEY, generated);
  return generated;
}

function isValidCheckoutUrl(value: string) {
  try {
    const url = new URL(value);

    if (url.protocol === "https:") {
      return true;
    }

    return (
      process.env.NODE_ENV !== "production" &&
      url.protocol === "http:" &&
      (url.hostname === "localhost" || url.hostname === "127.0.0.1")
    );
  } catch {
    return false;
  }
}

function CheckoutDetailsForm({ initialCustomer, checkoutItems, checkoutTotal }: CheckoutDetailsFormProps) {
  // Debug hook-order fix (#310): all checkout form hooks live in this mounted-only form component.
  const router = useRouter();
  const { isLoading: isAuthLoading, session } = useAuthSession();
  const [isCreating, setIsCreating] = useState(false);
  const [isConfirmingMock, setIsConfirmingMock] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mockOrderId, setMockOrderId] = useState<string | null>(null);
  const authHref = buildAuthPageHref("/auth/login", CHECKOUT_REDIRECT_PATH);

  const defaultValues = useMemo<CheckoutFormValues>(
    () => ({
      full_name: initialCustomer?.full_name ?? "",
      phone: initialCustomer?.phone ?? "",
      country: "საქართველო",
      city: initialCustomer?.city ?? "",
      address_line1: initialCustomer?.address_line1 ?? "",
      address_line2: initialCustomer?.address_line2 ?? "",
      notes: initialCustomer?.notes ?? "",
      acceptedRules: false,
    }),
    [initialCustomer],
  );

  const form = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues,
  });
  const acceptedRules = form.watch("acceptedRules");

  async function startCheckout(values: CheckoutFormValues) {
    if (isAuthLoading) {
      setError("ავტორიზაციის შემოწმება მიმდინარეობს...");
      return;
    }

    if (!session) {
      router.push(authHref);
      return;
    }

    setIsCreating(true);
    setError(null);
    setMockOrderId(null);

    console.info("checkout_submit_started", {
      itemCount: checkoutItems.length,
      totalGel: checkoutTotal,
    });

    try {
      const response = await fetch("/api/checkout/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items: checkoutItems.map((item) => ({ productId: item.productId, qty: item.qty })),
          anonId: getAnonId(),
          acceptedRules: values.acceptedRules,
          customer: {
            full_name: values.full_name,
            phone: values.phone,
            country: values.country,
            city: values.city,
            address_line1: values.address_line1,
            address_line2: values.address_line2,
            notes: values.notes,
          },
        }),
      });

      const data = (await response.json().catch(() => null)) as CheckoutCreateResponse | null;

      console.info("checkout_create_response", {
        httpStatus: response.status,
        ok: response.ok,
        payload: data,
      });

      if (!response.ok || !data?.ok) {
        console.error("checkout_create_failed_response", data);
        if (response.status === 401) {
          router.push(authHref);
          return;
        }

        setError(data?.error || "გადახდის სესიის შექმნა ვერ მოხერხდა.");
        return;
      }

      if (!data.orderId) {
        console.error("checkout_create_missing_order_id", data);
        setError("შეკვეთის იდენტიფიკატორი ვერ მოიძებნა.");
        return;
      }

      rememberPendingCheckoutOrderId(data.orderId);

      if (data.isMock) {
        setMockOrderId(data.orderId);
        return;
      }

      if (!data.checkoutUrl || !isValidCheckoutUrl(data.checkoutUrl)) {
        console.error("Invalid checkout response:", data);
        setError(data.error || "გადახდის სესიის შექმნა ვერ მოხერხდა.");
        return;
      }

      console.info("checkout_redirect_to_unipay", {
        orderId: data.orderId,
        checkoutUrl: data.checkoutUrl,
      });

      window.location.assign(data.checkoutUrl);
    } catch (checkoutError) {
      console.error("checkout_submit_failed", checkoutError);
      setError(checkoutError instanceof Error ? checkoutError.message : "გადახდის სესიის შექმნა ვერ მოხერხდა.");
    } finally {
      setIsCreating(false);
    }
  }

  async function confirmMockPayment() {
    if (!mockOrderId) {
      return;
    }

    setIsConfirmingMock(true);
    setError(null);

    console.info("checkout_mock_confirm_start", { orderId: mockOrderId });

    try {
      const response = await fetch("/api/payments/unipay/mock-success", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ orderId: mockOrderId }),
      });

      const payload = (await response.json().catch(() => null)) as { error?: string; redirectUrl?: string } | null;

      console.info("checkout_mock_confirm_response", {
        orderId: mockOrderId,
        httpStatus: response.status,
        payload,
      });

      if (!response.ok) {
        throw new Error(payload?.error || "მოქ გადახდის დადასტურება ვერ შესრულდა.");
      }

      const redirectUrl = payload?.redirectUrl ?? `/checkout/success?orderId=${mockOrderId}&source=mock`;
      window.location.assign(redirectUrl);
    } catch (mockError) {
      console.error("checkout_mock_confirm_failed", mockError);
      setError(mockError instanceof Error ? mockError.message : "მოქ გადახდის დადასტურება ვერ შესრულდა.");
    } finally {
      setIsConfirmingMock(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
      <form onSubmit={form.handleSubmit(startCheckout)} className="space-y-5 bg-white p-6">
        <h2 className="font-editorial text-3xl text-black">მიწოდების ინფორმაცია</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-sm text-black sm:col-span-2">
            <span>სახელი და გვარი *</span>
            <Input {...form.register("full_name")} placeholder="შეიყვანე სახელი და გვარი" />
            {form.formState.errors.full_name ? (
              <p className="text-xs text-red-700">{form.formState.errors.full_name.message}</p>
            ) : null}
          </label>

          <label className="space-y-1 text-sm text-black">
            <span>ტელეფონი *</span>
            <Input {...form.register("phone")} placeholder="მაგ: 5XXXXXXXX" />
            {form.formState.errors.phone ? (
              <p className="text-xs text-red-700">{form.formState.errors.phone.message}</p>
            ) : null}
          </label>

          <label className="space-y-1 text-sm text-black">
            <span>ქვეყანა</span>
            <input type="hidden" {...form.register("country")} />
            <Input value="საქართველო" readOnly aria-readonly />
          </label>

          <label className="space-y-1 text-sm text-black">
            <span>ქალაქი *</span>
            <Input {...form.register("city")} placeholder="მაგ: თბილისი" />
            {form.formState.errors.city ? <p className="text-xs text-red-700">{form.formState.errors.city.message}</p> : null}
          </label>

          <label className="space-y-1 text-sm text-black sm:col-span-2">
            <span>მისამართი *</span>
            <Input {...form.register("address_line1")} placeholder="ქუჩა, ნომერი" />
            {form.formState.errors.address_line1 ? (
              <p className="text-xs text-red-700">{form.formState.errors.address_line1.message}</p>
            ) : null}
          </label>

          <label className="space-y-1 text-sm text-black sm:col-span-2">
            <span>დამატებითი მისამართი</span>
            <Input {...form.register("address_line2")} placeholder="ბინა, სადარბაზო და სხვა" />
          </label>

          <label className="space-y-1 text-sm text-black sm:col-span-2">
            <span>შენიშვნა</span>
            <textarea
              {...form.register("notes")}
              rows={3}
              className="w-full border border-neutral-200 bg-white px-3 py-2 text-black placeholder:text-neutral-400 focus:border-black focus:outline-none focus:ring-2 focus:ring-black/10"
              placeholder="მაგ: კარი 12, სართული 3"
            />
          </label>
        </div>

        <div className="space-y-2 border-t border-neutral-100 pt-4">
          <label
            className={cn(
              "flex items-start gap-3 text-sm leading-6 text-neutral-700 transition-colors",
              acceptedRules && "text-neutral-400",
            )}
          >
            <input
              type="checkbox"
              {...form.register("acceptedRules")}
              className="mt-1 h-4 w-4 border-neutral-300 text-black focus:ring-black/20"
            />
            <span>
              ვეთანხმები საიტის{" "}
              <AppLink href="/rules" className="font-bold text-inherit underline underline-offset-2">
                წესებსა და პირობებს
              </AppLink>
              .
            </span>
          </label>
          {form.formState.errors.acceptedRules ? (
            <p className="text-xs text-red-700">{form.formState.errors.acceptedRules.message}</p>
          ) : null}
        </div>

        {error ? <p className="text-sm text-red-700">{error}</p> : null}

        {mockOrderId ? (
          <div className="space-y-3 border border-neutral-200 bg-neutral-50 p-4">
            <p className="text-sm text-neutral-700">
              მოქ რეჟიმი აქტიურია. შეკვეთა შეიქმნა (`{mockOrderId.slice(0, 8)}`), ახლა შეგიძლია გადახდის სიმულაცია.
            </p>
            <Button
              type="button"
              variant="primary"
              onClick={confirmMockPayment}
              disabled={isConfirmingMock}
              className="uppercase tracking-[0.12em]"
            >
              {isConfirmingMock ? "მიმდინარეობს..." : "მოქ გადახდა ახლა"}
            </Button>
          </div>
        ) : null}

        <Button
          type="submit"
          variant="primary"
          disabled={isAuthLoading || isCreating || Boolean(mockOrderId)}
          className="w-full uppercase tracking-[0.14em]"
        >
          {isAuthLoading
            ? "ავტორიზაციის შემოწმება..."
            : isCreating
              ? "მიმდინარეობს..."
              : mockOrderId
                ? "შეკვეთა შექმნილია"
                : "გადახდა"}
        </Button>
      </form>

      <div className="space-y-5 bg-neutral-50 p-6">
        <h2 className="font-editorial text-3xl text-black">შეკვეთის შეჯამება</h2>
        <div className="space-y-3 text-sm text-neutral-700">
          {checkoutItems.map((item) => (
            <div
              key={item.productId}
              className="flex items-center justify-between border-b border-neutral-200 pb-2 last:border-b-0"
            >
              <span>
                {item.name} x {item.qty}
              </span>
              <span className="font-medium text-black">{formatGel(item.priceGel * item.qty)}</span>
            </div>
          ))}
        </div>

        <div className="border-t border-neutral-300 pt-4 text-2xl font-semibold text-black">
          ჯამი: {formatGel(checkoutTotal)}
        </div>
        <p className="text-sm leading-7 text-neutral-600">
          შეკვეთა გადახდილად ჩაითვლება მხოლოდ UniPAY-ის სერვერული დადასტურების შემდეგ. თუ ბანკიდან დაბრუნებისას
          სტატუსი დაუყოვნებლივ არ გამოჩნდა, გვერდი ავტომატურად შეამოწმებს შეკვეთას.
        </p>
      </div>
    </div>
  );
}

export function CheckoutPanel({ initialCustomer }: CheckoutPanelProps) {
  const router = useRouter();
  const { items, totalGel } = useCart();
  const { initialUserId, isLoading, session } = useAuthSession();

  const checkoutItems = Array.isArray(items) ? items : [];
  const checkoutTotal = Number.isFinite(Number(totalGel)) ? Number(totalGel) : 0;
  const authHref = buildAuthPageHref("/auth/login", CHECKOUT_REDIRECT_PATH);
  const hasPendingSessionRefresh = Boolean(session?.user.id) && session?.user.id !== initialUserId;

  useEffect(() => {
    if (isLoading || session) {
      return;
    }

    router.replace(authHref);
  }, [authHref, isLoading, router, session]);

  if (isLoading || hasPendingSessionRefresh) {
    return (
      <div className="border border-neutral-200 bg-white p-6 text-sm text-neutral-600">
        ავტორიზაციის შემოწმება მიმდინარეობს...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="border border-neutral-200 bg-white p-6 text-sm text-neutral-600">
        ავტორიზაციის გვერდზე გადამისამართება...
      </div>
    );
  }

  // Debug hook-order fix (#310): keep the parent branch hook-free after auth/cart hooks so conditional
  // UI states never change the hook count for this component between renders.
  if (checkoutItems.length === 0) {
    return (
      <div className="border border-dashed border-[#d7d7d7] bg-white p-12 text-center">
        <p className="text-[#111111]">გადახდაზე გადასასვლელად ჯერ კალათა შეავსე.</p>
        <AppLink href="/products" variant="outline" tone="light" className="mt-4 uppercase tracking-[0.12em]">
          პროდუქტების ნახვა
        </AppLink>
      </div>
    );
  }

  return (
    <CheckoutDetailsForm
      initialCustomer={initialCustomer}
      checkoutItems={checkoutItems}
      checkoutTotal={checkoutTotal}
    />
  );
}
