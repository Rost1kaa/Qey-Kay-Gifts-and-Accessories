"use client";

import { useEffect, useState } from "react";

import { AppLink } from "@/components/ui/AppLink";
import { clearPendingCheckoutOrderId, readPendingCheckoutOrderId } from "@/lib/checkout-storage";

import { CartSuccessCleanup } from "./cart-success-cleanup";

interface CheckoutSuccessStatusProps {
  initialOrderId: string | null;
  invoiceId: string | null;
  paymentId: string | null;
  source: string | null;
  statusHint: string | null;
}

interface CheckoutStatusSuccessPayload {
  ok: true;
  orderId: string;
  status: string;
  paymentStatus?: string | null;
  paid: boolean;
  paidAt?: string | null;
  invoiceNumber?: string | null;
  invoiceUrl?: string | null;
  productIds: string[];
  totalGel: number;
}

interface CheckoutStatusErrorPayload {
  ok: false;
  error?: string;
}

type CheckoutStatusPayload = CheckoutStatusSuccessPayload | CheckoutStatusErrorPayload | null;
type CheckoutStatusPhase = "checking" | "paid" | "pending" | "failed" | "missing" | "error";

interface CheckoutStatusState {
  phase: CheckoutStatusPhase;
  message: string;
  orderId: string | null;
  invoiceNumber: string | null;
  invoiceUrl: string | null;
  productIds: string[];
}

function normalizeOrderId(value: string | null | undefined) {
  if (!value) {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function getStateFromPayload(payload: CheckoutStatusSuccessPayload): CheckoutStatusState {
  const productIds = Array.isArray(payload.productIds) ? payload.productIds.filter(Boolean) : [];

  if (payload.paid) {
    return {
      phase: "paid",
      message: "გადახდა წარმატებით დადასტურდა. შეკვეთა მიღებულია და დამუშავება დაწყებულია.",
      orderId: payload.orderId,
      invoiceNumber: payload.invoiceNumber ?? null,
      invoiceUrl: payload.invoiceUrl ?? null,
      productIds,
    };
  }

  if (payload.status === "failed") {
    return {
      phase: "failed",
      message: "გადახდა ვერ დადასტურდა. საჭიროების შემთხვევაში სცადეთ თავიდან.",
      orderId: payload.orderId,
      invoiceNumber: payload.invoiceNumber ?? null,
      invoiceUrl: payload.invoiceUrl ?? null,
      productIds,
    };
  }

  return {
    phase: "pending",
    message: "გადახდის სტატუსი მოწმდება...",
    orderId: payload.orderId,
    invoiceNumber: payload.invoiceNumber ?? null,
    invoiceUrl: payload.invoiceUrl ?? null,
    productIds,
  };
}

function getCheckoutStatusError(payload: CheckoutStatusPayload) {
  if (!payload || payload.ok) {
    return null;
  }

  return payload.error ?? null;
}

export function CheckoutSuccessStatus({
  initialOrderId,
  invoiceId,
  paymentId,
  source,
  statusHint,
}: CheckoutSuccessStatusProps) {
  const normalizedInitialOrderId = normalizeOrderId(initialOrderId);

  const [state, setState] = useState<CheckoutStatusState>(() => ({
    phase: "checking",
    message: "გადახდის სტატუსი მოწმდება...",
    orderId: normalizedInitialOrderId,
    invoiceNumber: invoiceId,
    invoiceUrl: null,
    productIds: [],
  }));

  const [resolvedOrderId] = useState<string | null>(
    () => normalizedInitialOrderId ?? normalizeOrderId(readPendingCheckoutOrderId()),
  );

  useEffect(() => {
    const verifiedOrderId = resolvedOrderId;

    if (!verifiedOrderId) {
      const timeoutId = window.setTimeout(() => {
        setState({
          phase: "missing",
          message: "გადახდის სტატუსის ავტომატურად შემოწმება ვერ მოხერხდა.",
          orderId: null,
          invoiceNumber: null,
          invoiceUrl: null,
          productIds: [],
        });
      }, 0);

      return () => window.clearTimeout(timeoutId);
    }

    let cancelled = false;
    const orderIdToVerify = verifiedOrderId;
    let intervalId: number | null = null;

    async function verifyStatus() {
      console.info("checkout_success_verify_start", {
        orderId: orderIdToVerify,
        source,
        statusHint,
        paymentId,
      });

      try {
        const response = await fetch(`/api/checkout/status?orderId=${encodeURIComponent(orderIdToVerify)}`, {
          method: "GET",
          cache: "no-store",
        });

        const payload = (await response.json().catch(() => null)) as CheckoutStatusPayload;

        console.info("checkout_success_verify_response", {
          orderId: orderIdToVerify,
          httpStatus: response.status,
          payload,
        });

        if (cancelled) {
          return;
        }

        if (!response.ok || !payload?.ok) {
          if (response.status === 404) {
            clearPendingCheckoutOrderId();
          }

          setState({
            phase: response.status === 404 ? "missing" : "error",
            message: getCheckoutStatusError(payload) || "გადახდის სტატუსის შემოწმება ვერ მოხერხდა.",
            orderId: orderIdToVerify,
            invoiceNumber: null,
            invoiceUrl: null,
            productIds: [],
          });
          return;
        }

        const nextState = getStateFromPayload(payload);
        setState(nextState);

        if (nextState.phase === "paid" || nextState.phase === "failed") {
          clearPendingCheckoutOrderId();
          if (intervalId) {
            window.clearInterval(intervalId);
          }
        }
      } catch (error) {
        console.error("checkout_success_verify_failed", {
          orderId: orderIdToVerify,
          error: error instanceof Error ? error.message : "Unknown error",
        });

        if (cancelled) {
          return;
        }

        setState({
          phase: "error",
          message: "გადახდის სტატუსის შემოწმება ვერ მოხერხდა.",
          orderId: orderIdToVerify,
          invoiceNumber: null,
          invoiceUrl: null,
          productIds: [],
        });
      }
    }

    void verifyStatus();
    intervalId = window.setInterval(() => {
      if (!cancelled) {
        void verifyStatus();
      }
    }, 3000);

    return () => {
      cancelled = true;
      if (intervalId) {
        window.clearInterval(intervalId);
      }
    };
  }, [paymentId, resolvedOrderId, source, statusHint]);

  const shouldClearCart = state.phase === "paid" && state.productIds.length > 0;

  return (
    <div className="border border-neutral-200 bg-white p-10">
      {shouldClearCart ? <CartSuccessCleanup productIds={state.productIds} /> : null}

      <h1 className="font-editorial text-5xl text-black">გადახდის სტატუსი</h1>
      <p className="mt-4 text-sm text-neutral-600">{state.message}</p>

      <dl className="mt-6 grid gap-3 text-sm text-neutral-600 sm:grid-cols-2">
        <div>
          <dt className="text-xs uppercase tracking-[0.12em] text-neutral-500">შეკვეთა</dt>
          <dd className="mt-1 text-black">{state.orderId ?? "-"}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-[0.12em] text-neutral-500">ინვოისი</dt>
          <dd className="mt-1 text-black">{state.invoiceNumber ?? invoiceId ?? "-"}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-[0.12em] text-neutral-500">სტატუსი</dt>
          <dd className="mt-1 text-black">
            {state.phase === "checking"
              ? "მოწმდება"
              : state.phase === "paid"
                ? "დადასტურდა"
                : state.phase === "failed"
                  ? "ვერ დადასტურდა"
                  : state.phase === "pending"
                    ? "დამუშავების პროცესშია"
                    : "ვერ განისაზღვრა"}
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-[0.12em] text-neutral-500">წყარო</dt>
          <dd className="mt-1 text-black">{source ?? "-"}</dd>
        </div>
      </dl>

      <div className="mt-7 flex flex-wrap gap-3">
        <AppLink href="/account/orders" variant="pill" tone="light" className="uppercase tracking-[0.12em]">
          ჩემი შეკვეთები
        </AppLink>
        {state.invoiceUrl ? (
          <AppLink href={state.invoiceUrl} variant="pill" tone="light" className="uppercase tracking-[0.12em]">
            ინვოისის ჩამოტვირთვა
          </AppLink>
        ) : null}
        <AppLink href="/" variant="outline" tone="light" className="uppercase tracking-[0.12em]">
          მთავარზე დაბრუნება
        </AppLink>
      </div>
    </div>
  );
}
