/** Ադմինի մենյուի cookie-ն (ադմինը տեսնում է ադմինի հղումները նաև դուրս գալուց հետո)։ */

const ADMIN_NAVIGATION_COOKIE = "library_admin_navigation";

export function createAdminNavigationCookie(request: Request) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${ADMIN_NAVIGATION_COOKIE}=1; Path=/; Max-Age=2592000; HttpOnly; SameSite=Lax${secure}`;
}

export function clearAdminNavigationCookie(request: Request) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${ADMIN_NAVIGATION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${secure}`;
}

export function hasAdminNavigationCookie(request: Request) {
  const cookies = request.headers.get("cookie") ?? "";
  return cookies
    .split(";")
    .map((cookie) => cookie.trim())
    .some((cookie) => cookie === `${ADMIN_NAVIGATION_COOKIE}=1`);
}

// Ինչ է անում այս ֆայլը. ստեղծում, ջնջում և կարդում է `library_admin_navigation` cookie-ն։
// Կանչվում է `admin.server.ts` մուտքի միջոցով (root.tsx, auth-logout.ts, admin.tsx)։
