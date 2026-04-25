import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_SITE_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_MEDIA_URL: z.string().url().default("https://cdn.qey.ge"),
  NEXT_PUBLIC_GA_MEASUREMENT_ID: z.string().optional(),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  R2_ACCOUNT_ID: z.string().optional(),
  R2_BUCKET: z.string().optional(),
  R2_ACCESS_KEY_ID: z.string().optional(),
  R2_SECRET_ACCESS_KEY: z.string().optional(),
  RECAPTCHA_SECRET_KEY: z.string().optional(),
  REVALIDATE_SECRET: z.string().default("local-revalidate-secret"),
  ADMIN_EMAILS: z.string().default("admin@example.com"),
  DATA_PROVIDER: z.enum(["auto", "supabase"]).default("supabase"),
  ALLOW_LOCAL_ADMIN: z
    .preprocess((value) => value === "true" || value === true, z.boolean())
    .default(false),
  UNIPAY_API_BASE_URL: z.string().url().default("https://apiv2.unipay.com"),
  UNIPAY_MERCHANT_ID: z.string().optional(),
  UNIPAY_SECRET_KEY: z.string().optional(),
  UNIPAY_WEBHOOK_SECRET: z.string().optional(),
  UNIPAY_REDIRECT_URL: z.string().url().optional(),
  UNIPAY_NOTIFY_URL: z.string().url().optional(),
  UNIPAY_LANG: z.string().default("ka"),
  UNIPAY_PRICE_CURRENCY: z.string().default("GEL"),
  UNIPAY_MOCK_MODE: z
    .preprocess((value) => value === "true" || value === true, z.boolean())
    .default(false),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM_EMAIL: z.string().email().default("support@qey.ge"),
  SMTP_FROM_NAME: z.string().default("Qey"),
  SMTP_FROM_ORDERS: z.string().email().optional(),
  SMTP_FROM_CONTACT: z.string().email().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables", parsed.error.format());
  throw new Error("Invalid environment variables");
}

export const env = parsed.data;

export const isSupabaseAuthConfigured =
  !!env.NEXT_PUBLIC_SUPABASE_URL &&
  !!env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseAdminConfigured =
  isSupabaseAuthConfigured &&
  !!env.SUPABASE_SERVICE_ROLE_KEY;

export const isSupabaseConfigured = isSupabaseAdminConfigured;

export const isProduction = env.NODE_ENV === "production";

export const requiredSupabaseAuthEnvKeys = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
] as const;

export const requiredSupabaseEnvKeys = [
  ...requiredSupabaseAuthEnvKeys,
  "SUPABASE_SERVICE_ROLE_KEY",
] as const;

export function getMissingSupabaseAuthEnvKeys() {
  return requiredSupabaseAuthEnvKeys.filter((key) => !env[key]);
}

export function getSupabaseAuthConfigErrorMessage() {
  const missing = getMissingSupabaseAuthEnvKeys();
  return `Supabase auth configuration missing. Set: ${missing.join(", ")}.`;
}

export function getMissingSupabaseEnvKeys() {
  return requiredSupabaseEnvKeys.filter((key) => !env[key]);
}

export function getSupabaseConfigErrorMessage() {
  const missing = getMissingSupabaseEnvKeys();
  return `Supabase configuration missing. Set: ${missing.join(", ")}.`;
}

export const requiredR2EnvKeys = [
  "R2_ACCOUNT_ID",
  "R2_BUCKET",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
] as const;

export function getMissingR2EnvKeys() {
  return requiredR2EnvKeys.filter((key) => !env[key]);
}

export function getR2ConfigErrorMessage() {
  const missing = getMissingR2EnvKeys();
  return `Cloudflare R2 configuration missing. Set: ${missing.join(", ")}.`;
}

export const adminEmailSet = new Set(
  env.ADMIN_EMAILS.split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean),
);
