export const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

type GtagEventParams = {
  action: string;
  category?: string;
  label?: string;
  value?: number;
};

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function pageview(url: string) {
  if (!GA_ID || typeof window === "undefined") {
    return;
  }

  window.gtag?.("config", GA_ID, {
    page_path: url,
  });
}

export function event({ action, category, label, value }: GtagEventParams) {
  if (!GA_ID || typeof window === "undefined") {
    return;
  }

  window.gtag?.("event", action, {
    event_category: category,
    event_label: label,
    value,
  });
}

