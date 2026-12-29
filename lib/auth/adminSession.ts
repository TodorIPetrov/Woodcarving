import "server-only";
import { createHash, createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export const ADMIN_SESSION_COOKIE = "kw_admin_session";
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const THIRTY_DAYS_MS = 30 * ONE_DAY_MS;

function getSessionSecret(): string {
  if (process.env.ADMIN_SESSION_SECRET) {
    return process.env.ADMIN_SESSION_SECRET;
  }
  return createHash("sha256")
    .update(`${process.env.ADMIN_PASSWORD || ""}:${process.env.FIREBASE_PRIVATE_KEY || "kw-salt"}`)
    .digest("hex");
}

function signExpiry(expiryMs: number): string {
  return createHmac("sha256", getSessionSecret())
    .update(String(expiryMs))
    .digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function isAdminPasswordConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
}

export function verifyAdminPassword(input: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || expected.trim().length === 0) {
    return false;
  }
  return safeEqual(input, expected);
}

export function createAdminSessionCookie(rememberMe: boolean): void {
  const ttlMs = rememberMe ? THIRTY_DAYS_MS : ONE_DAY_MS;
  const expiryMs = Date.now() + ttlMs;
  const signature = signExpiry(expiryMs);
  const token = `${expiryMs}.${signature}`;

  const cookieStore = cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(rememberMe ? { maxAge: 30 * 24 * 60 * 60 } : {}),
  });
}

export function clearAdminSessionCookie(): void {
  const cookieStore = cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function isAdminAuthenticated(): Promise<boolean> {
  if (!isAdminPasswordConfigured()) {
    return false;
  }
  const cookieStore = cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [expiryStr, signature] = parts;
  const expiryMs = Number(expiryStr);
  if (!Number.isFinite(expiryMs) || expiryMs <= Date.now()) {
    return false;
  }

  const expectedSignature = signExpiry(expiryMs);
  return safeEqual(signature, expectedSignature);
}

export async function requireAdminAuth(): Promise<void> {
  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    throw new Error("Unauthorized");
  }
}
