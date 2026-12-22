"use server";

import { cookies, headers } from "next/headers";

const SESSION_COOKIE_NAME = "siyaram_admin_session";

async function getCookieOptions() {
  const headerStore = await headers();
  const proto = headerStore.get("x-forwarded-proto") || "";
  const origin = headerStore.get("origin") || "";
  const isHttps =
    proto.includes("https") ||
    origin.startsWith("https://") ||
    process.env.NODE_ENV === "production";

  if (isHttps) {
    return {
      httpOnly: true,
      secure: true,
      sameSite: "none" as const,
      partitioned: true,
      path: "/",
    };
  }

  return {
    httpOnly: true,
    secure: false,
    sameSite: "lax" as const,
    path: "/",
  };
}

export async function login(password: string): Promise<boolean> {
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) {
    console.error("ADMIN_PASSWORD environment variable is not set.");
    return false;
  }

  if (password === adminPassword) {
    const cookieStore = await cookies();
    const opts = await getCookieOptions();
    cookieStore.set(SESSION_COOKIE_NAME, "true", {
      ...opts,
      maxAge: 60 * 60 * 24 * 7, // 1 week
    });
    return true;
  }

  return false;
}

export async function logout(): Promise<void> {
  const cookieStore = await cookies();
  const opts = await getCookieOptions();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    ...opts,
    maxAge: 0,
  });
}

export async function checkAuth(): Promise<boolean> {
  const cookieStore = await cookies();
  return cookieStore.has(SESSION_COOKIE_NAME);
}
