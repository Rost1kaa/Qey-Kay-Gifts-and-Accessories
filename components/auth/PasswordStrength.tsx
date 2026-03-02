"use client";

import { cn } from "@/lib/utils";

type StrengthLocale = "ka" | "en";
type StrengthLevel = "weak" | "medium" | "strong";

interface PasswordStrengthProps {
  value: string;
  locale?: StrengthLocale;
  showChecklist?: boolean;
  className?: string;
}

interface RuleState {
  key: "length" | "uppercase" | "lowercase" | "number" | "symbol";
  met: boolean;
}

const copy = {
  ka: {
    title: "პაროლის სიმტკიცე",
    levels: {
      weak: "სუსტი",
      medium: "საშუალო",
      strong: "ძლიერი",
    },
    checklist: {
      length: "მინიმუმ 8 სიმბოლო",
      uppercase: "დიდი ასო",
      lowercase: "პატარა ასო",
      number: "ციფრი",
      symbol: "სიმბოლო",
    },
  },
  en: {
    title: "Password Strength",
    levels: {
      weak: "Weak",
      medium: "Medium",
      strong: "Strong",
    },
    checklist: {
      length: "At least 8 characters",
      uppercase: "Uppercase letter",
      lowercase: "Lowercase letter",
      number: "Number",
      symbol: "Symbol",
    },
  },
} as const;

function evaluate(value: string): RuleState[] {
  return [
    { key: "length", met: value.length >= 8 },
    { key: "uppercase", met: /[A-Z]/.test(value) },
    { key: "lowercase", met: /[a-z]/.test(value) },
    { key: "number", met: /\d/.test(value) },
    { key: "symbol", met: /[^A-Za-z0-9]/.test(value) },
  ];
}

function levelByScore(score: number): StrengthLevel {
  if (score === 5) {
    return "strong";
  }
  if (score >= 3) {
    return "medium";
  }
  return "weak";
}

function MeterFill({ level, score }: { level: StrengthLevel; score: number }) {
  return (
    <div
      className={cn(
        "h-full rounded-full transition-all duration-500 ease-out",
        level === "strong" ? "bg-black" : level === "medium" ? "bg-neutral-500" : "bg-neutral-300",
      )}
      style={{ width: `${(score / 5) * 100}%` }}
    />
  );
}

function RuleIcon({ met }: { met: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex h-4 w-4 items-center justify-center rounded-full transition-all duration-300",
        met ? "border border-black bg-black text-white" : "border border-neutral-300 bg-white",
      )}
      aria-hidden="true"
    >
      {met ? (
        <svg viewBox="0 0 12 12" className="h-2.5 w-2.5 fill-none stroke-current stroke-[2.2]">
          <path d="M2 6.1 4.5 8.5 10 3" />
        </svg>
      ) : null}
    </span>
  );
}

export function PasswordStrength({
  value,
  locale = "ka",
  showChecklist = true,
  className,
}: PasswordStrengthProps) {
  const content = copy[locale];
  const rules = evaluate(value);
  const score = rules.filter((rule) => rule.met).length;
  const level = levelByScore(score);

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs uppercase tracking-[0.12em] text-neutral-600">{content.title}</p>
        <span
          className={cn(
            "rounded-full border px-3 py-1 text-[11px] font-medium uppercase tracking-[0.08em] transition-colors duration-300",
            level === "strong"
              ? "border-black bg-black text-white"
              : level === "medium"
                ? "border-neutral-300 bg-neutral-100 text-neutral-700"
                : "border-neutral-200 bg-neutral-50 text-neutral-600",
          )}
        >
          {content.levels[level]}
        </span>
      </div>

      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={5}
        aria-valuenow={score}
        aria-label={content.title}
      >
        <MeterFill level={level} score={score} />
      </div>

      {showChecklist ? (
        <ul className="space-y-1.5">
          {rules.map((rule) => (
            <li
              key={rule.key}
              className={cn(
                "flex items-center gap-2 text-xs transition-all duration-300",
                rule.met ? "translate-x-0 text-black opacity-100" : "translate-x-1 text-neutral-500 opacity-75",
              )}
            >
              <RuleIcon met={rule.met} />
              <span>{content.checklist[rule.key]}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
