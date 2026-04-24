"use client";

import { useEffect } from "react";

interface ClientErrorPayload {
  type: "error" | "unhandledrejection";
  message: string;
  stack?: string;
  source?: string;
  lineno?: number;
  colno?: number;
  url?: string;
  userAgent?: string;
  reason?: string;
}

function sendClientError(payload: ClientErrorPayload) {
  void fetch("/api/client-error", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => {
    // Best-effort logging only.
  });
}

export function ClientErrorListener() {
  useEffect(() => {
    function handleError(event: ErrorEvent) {
      sendClientError({
        type: "error",
        message: event.message || "უცნობი კლიენტური შეცდომა",
        stack: event.error instanceof Error ? event.error.stack : undefined,
        source: event.filename || undefined,
        lineno: event.lineno || undefined,
        colno: event.colno || undefined,
        url: window.location.href,
        userAgent: window.navigator.userAgent,
      });
    }

    function handleUnhandledRejection(event: PromiseRejectionEvent) {
      const reason =
        event.reason instanceof Error
          ? event.reason.message
          : typeof event.reason === "string"
            ? event.reason
            : JSON.stringify(event.reason);

      sendClientError({
        type: "unhandledrejection",
        message: "დაუმუშავებელი promise შეცდომა",
        stack: event.reason instanceof Error ? event.reason.stack : undefined,
        reason,
        url: window.location.href,
        userAgent: window.navigator.userAgent,
      });
    }

    window.addEventListener("error", handleError);
    window.addEventListener("unhandledrejection", handleUnhandledRejection);

    return () => {
      window.removeEventListener("error", handleError);
      window.removeEventListener("unhandledrejection", handleUnhandledRejection);
    };
  }, []);

  return null;
}
