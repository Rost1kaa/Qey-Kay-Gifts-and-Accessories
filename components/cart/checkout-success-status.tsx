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
  paid: boolean;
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
      productIds,
    };
  }

  if (payload.status === "failed") {
    return {
      phase: "failed",
      message: "გადახდა ვერ დადასტურდა. საჭიროების შემთხვევაში სცადეთ თავიდან.",
      orderId: payload.orderId,
      productIds,
    };
  }

  return {
    phase: "pending",
    message: "გადახდის სტატუსი ჯერ დამუშავების პროცესშია. სცადეთ რამდენიმე წუთში ხელახლა გადამოწმება.",
    orderId: payload.orderId,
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
    productIds: [],
  }));

  const [resolvedOrderId, setResolvedOrderId] = useState<string | null>(normalizedInitialOrderId);

  useEffect(() => {
    if (normalizedInitialOrderId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setResolvedOrderId(normalizedInitialOrderId);
      return;
    }

    setResolvedOrderId(normalizeOrderId(readPendingCheckoutOrderId()));
  }, [normalizedInitialOrderId]);

  useEffect(() => {
    const verifiedOrderId = resolvedOrderId;

    if (!verifiedOrderId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState({
        phase: "missing",
        message: "გადახდის სტატუსის ავტომატურად შემოწმება ვერ მოხერხდა.",
        orderId: null,
        productIds: [],
      });
      return;
    }

    let cancelled = false;
    const orderIdToVerify = verifiedOrderId;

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
            productIds: [],
          });
          return;
        }

        const nextState = getStateFromPayload(payload);
        setState(nextState);

        if (nextState.phase === "paid" || nextState.phase === "failed") {
          clearPendingCheckoutOrderId();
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
          productIds: [],
        });
      }
    }

    void verifyStatus();

    return () => {
      cancelled = true;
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
          <dd className="mt-1 text-black">{invoiceId ?? "-"}</dd>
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
        <AppLink href="/" variant="outline" tone="light" className="uppercase tracking-[0.12em]">
          მთავარზე დაბრუნება
        </AppLink>
      </div>
    </div>
  );
}
