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
  payment_status?: string;
  paid: boolean;
  productIds: string[];
  totalGel: number;
  invoice_url?: string | null;
  invoice_number?: string | null;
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
  invoiceUrl: string | null;
  invoiceNumber: string | null;
}

function normalizeOrderId(value: string | null | undefined) {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function getStateFromPayload(payload: CheckoutStatusSuccessPayload): CheckoutStatusState {
  const productIds = Array.isArray(payload.productIds) ? payload.productIds.filter(Boolean) : [];
  const invoiceUrl = payload.invoice_url ?? null;
  const invoiceNumber = payload.invoice_number ?? null;

  if (payload.paid) {
    return {
      phase: "paid",
      message: "გადახდა წარმატებით დადასტურდა. შეკვეთა მიღებულია და დამუშავება დაწყებულია.",
      orderId: payload.orderId,
      productIds,
      invoiceUrl,
      invoiceNumber,
    };
  }

  if (payload.status === "failed") {
    return {
      phase: "failed",
      message: "გადახდა ვერ დადასტურდა. საჭიროების შემთხვევაში სცადეთ თავიდან.",
      orderId: payload.orderId,
      productIds,
      invoiceUrl: null,
      invoiceNumber: null,
    };
  }

  return {
    phase: "pending",
    message: "გადახდის სტატუსი ჯერ დამუშავების პროცესშია. სტატუსი ავტომატურად განახლდება...",
    orderId: payload.orderId,
    productIds,
    invoiceUrl: null,
    invoiceNumber: null,
  };
}

function getCheckoutStatusError(payload: CheckoutStatusPayload) {
  if (!payload || payload.ok) return null;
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
    invoiceUrl: null,
    invoiceNumber: null,
  }));

  const [resolvedOrderId, setResolvedOrderId] = useState<string | null>(normalizedInitialOrderId);

  useEffect(() => {
    if (normalizedInitialOrderId) {
      setResolvedOrderId(normalizedInitialOrderId);
      return;
    }
    setResolvedOrderId(normalizeOrderId(readPendingCheckoutOrderId()));
  }, [normalizedInitialOrderId]);

  useEffect(() => {
    const verifiedOrderId = resolvedOrderId;

    if (!verifiedOrderId) {
      setState({
        phase: "missing",
        message: "გადახდის სტატუსის ავტომატურად შემოწმება ვერ მოხერხდა.",
        orderId: null,
        productIds: [],
        invoiceUrl: null,
        invoiceNumber: null,
      });
      return;
    }

    let cancelled = false;
    let done = false;

    async function checkOnce() {
      if (cancelled || done) return;

      console.info("checkout_success_verify_start", {
        orderId: verifiedOrderId,
        source,
        statusHint,
        paymentId,
      });

      try {
        const response = await fetch(`/api/checkout/status?orderId=${encodeURIComponent(verifiedOrderId ?? "")}`, {
          method: "GET",
          cache: "no-store",
        });

        const payload = (await response.json().catch(() => null)) as CheckoutStatusPayload;

        console.info("checkout_success_verify_response", {
          orderId: verifiedOrderId,
          httpStatus: response.status,
          payload,
        });

        if (cancelled) return;

        if (!response.ok || !payload?.ok) {
          if (response.status === 404) {
            clearPendingCheckoutOrderId();
            done = true;
          }

          setState({
            phase: response.status === 404 ? "missing" : "error",
            message: getCheckoutStatusError(payload) || "გადახდის სტატუსის შემოწმება ვერ მოხერხდა.",
            orderId: verifiedOrderId,
            productIds: [],
            invoiceUrl: null,
            invoiceNumber: null,
          });
          return;
        }

        const nextState = getStateFromPayload(payload);
        setState(nextState);

        if (nextState.phase === "paid" || nextState.phase === "failed") {
          clearPendingCheckoutOrderId();
          done = true;
        }
      } catch (error) {
        console.error("checkout_success_verify_failed", {
          orderId: verifiedOrderId,
          error: error instanceof Error ? error.message : "Unknown error",
        });

        if (cancelled) return;

        setState((prev) => ({
          ...prev,
          phase: "error",
          message: "გადახდის სტატუსის შემოწმება ვერ მოხერხდა.",
        }));
      }
    }

    void checkOnce();

    const intervalId = setInterval(() => { void checkOnce(); }, 3000);
    // Stop polling after 10 minutes
    const timeoutId = setTimeout(() => {
      done = true;
      clearInterval(intervalId);
    }, 10 * 60 * 1000);

    return () => {
      cancelled = true;
      done = true;
      clearInterval(intervalId);
      clearTimeout(timeoutId);
    };
  }, [paymentId, resolvedOrderId, source, statusHint]);

  const shouldClearCart = state.phase === "paid" && state.productIds.length > 0;
  const displayInvoiceNumber = state.invoiceNumber ?? invoiceId;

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
          <dd className="mt-1 text-black">{displayInvoiceNumber ?? "-"}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-[0.12em] text-neutral-500">სტატუსი</dt>
          <dd className="mt-1 text-black">
            {state.phase === "checking"
              ? "მოწმდება..."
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
        {state.phase === "paid" && state.invoiceUrl ? (
          <a
            href={state.invoiceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-black px-5 py-2.5 text-xs uppercase tracking-[0.12em] text-white transition-opacity hover:opacity-80"
          >
            ინვოისის ჩამოტვირთვა
          </a>
        ) : null}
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
