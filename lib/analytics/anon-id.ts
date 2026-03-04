import { nanoid } from "nanoid";

const ANON_COOKIE_NAME = "qey_anon_id";
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

function readCookie(name: string) {
  if (typeof document === "undefined") {
    return null;
  }

  const needle = `${name}=`;
  const chunks = document.cookie.split(";").map((chunk) => chunk.trim());
  const matched = chunks.find((chunk) => chunk.startsWith(needle));

  return matched ? decodeURIComponent(matched.slice(needle.length)) : null;
}

function writeCookie(name: string, value: string) {
  if (typeof document === "undefined") {
    return;
  }

  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${COOKIE_MAX_AGE_SECONDS}; SameSite=Lax${secure}`;
}

export function getOrCreateAnonId() {
  const existing = readCookie(ANON_COOKIE_NAME);
  if (existing) {
    return existing;
  }

  const generated = nanoid(12);
  writeCookie(ANON_COOKIE_NAME, generated);
  return generated;
}
