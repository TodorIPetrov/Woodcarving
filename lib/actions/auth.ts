"use server";

import {
  clearAdminSessionCookie,
  createAdminSessionCookie,
  isAdminAuthenticated,
  isAdminPasswordConfigured,
  verifyAdminPassword,
} from "@/lib/auth/adminSession";

export async function loginAdmin(password: string, rememberMe: boolean) {
  if (!isAdminPasswordConfigured()) {
    return {
      success: false,
      error: "ADMIN_PASSWORD не е конфигуриран в .env.local (или в настройките на хостинга).",
    };
  }

  if (!verifyAdminPassword(password || "")) {
    return {
      success: false,
      error: "Грешна парола",
    };
  }

  createAdminSessionCookie(Boolean(rememberMe));
  return { success: true };
}

export async function logoutAdmin() {
  clearAdminSessionCookie();
  return { success: true };
}

export async function checkAdminSession() {
  const authenticated = await isAdminAuthenticated();
  return { authenticated };
}
