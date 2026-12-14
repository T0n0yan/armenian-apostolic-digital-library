/** Ադմինի ստուգումը. ով է ադմին, ինչ իրավունքներ ունի, և նույն կայքից է՞ կանչը։ */

import { jwtVerify } from "jose";

import { parsePermissions, type AdminPermission } from "../../utils/admin-permissions";
import { getOptionalTelegramUser } from "../telegram-user.server";
import { getAccessConfiguration, getJwks } from "./access.server";
import { isOwnerIdentity } from "./owner.server";

export type AdminIdentity = {
  email: string;
  source: "cloudflare-access" | "telegram" | "local-development";
};

export type AdminAccess = AdminIdentity & { owner: boolean; permissions: AdminPermission[] };

export async function getOptionalTelegramAdmin(
  request: Request,
  database: D1Database,
): Promise<AdminAccess | null> {
  const user = await getOptionalTelegramUser(request);
  if (!user) return null;

  if (user.source === "local-development") {
    return { email: "local-development", source: "local-development", owner: true, permissions: [] };
  }

  // Կարգավորման մեջ նշված հաշիվները (OWNER_ACCOUNTS) միշտ գլխավոր ադմին են։
  if (await isOwnerIdentity(request, database, user)) {
    return { email: user.username ? (user.source === "google" ? user.username : `@${user.username}`) : user.displayName, source: "telegram", owner: true, permissions: [] };
  }

  const record = await database
    .prepare("SELECT users.role, access.owner, access.permissions FROM app_users AS users LEFT JOIN admin_access AS access ON access.user_id = users.id WHERE users.id = ? LIMIT 1")
    .bind(user.id)
    .first<{ role: string; owner: number | null; permissions: string | null }>();
  if (record?.role !== "admin") return null;

  return {
    email: user.username ? `@${user.username}` : user.displayName,
    source: "telegram",
    owner: record.owner === 1,
    permissions: parsePermissions(record.permissions),
  };
}

/** Whether this admin may do it: the owner always, others when the owner allowed it. */
export function can(admin: Pick<AdminAccess, "owner" | "permissions"> | null | undefined, permission: AdminPermission) {
  return Boolean(admin && (admin.owner || admin.permissions.includes(permission)));
}

const forbidden = () => new Response("Not allowed.", { status: 403, statusText: "Forbidden" });

/** The owner only: the /admin page and everything about other admins. */
export async function requireOwner(request: Request, database: D1Database) {
  const admin = await requireAdmin(request, database);
  if (!admin.owner) throw forbidden();
  return admin;
}

export async function requirePermission(request: Request, database: D1Database, permission: AdminPermission) {
  const admin = await requireAdmin(request, database);
  if (!can(admin, permission)) throw forbidden();
  return admin;
}

export async function requireAdmin(
  request: Request,
  database: D1Database,
): Promise<AdminAccess> {
  const telegramAdmin = await getOptionalTelegramAdmin(request, database);
  if (telegramAdmin) return telegramAdmin;

  const configuration = getAccessConfiguration();
  const token = request.headers.get("cf-access-jwt-assertion");

  if (!configuration || !token) {
    throw new Response("Admin access is not configured or authorized.", {
      status: 403,
      statusText: "Forbidden",
    });
  }

  try {
    const { payload } = await jwtVerify(token, getJwks(configuration.issuer), {
      algorithms: ["RS256"],
      audience: configuration.audience,
      issuer: configuration.issuer,
    });

    if (payload.type !== "app" || typeof payload.email !== "string") {
      throw new Error("Cloudflare Access identity is missing.");
    }

    // Cloudflare Access lets in only the owner's own accounts.
    return {
      email: payload.email,
      source: "cloudflare-access",
      owner: true,
      permissions: [],
    };
  } catch {
    throw new Response("Admin access token is invalid.", {
      status: 403,
      statusText: "Forbidden",
    });
  }
}

export function requireSameOrigin(request: Request) {
  const requestOrigin = new URL(request.url).origin;
  const submittedOrigin = request.headers.get("origin");

  if (submittedOrigin !== requestOrigin) {
    throw new Response("Cross-origin admin request is not allowed.", {
      status: 403,
      statusText: "Forbidden",
    });
  }
}

// Ինչ է անում այս ֆայլը. գտնում է ադմինին (Telegram/Google մուտք, OWNER_ACCOUNTS, admin_access կամ Cloudflare Access),
// ստուգում իրավունքները և կանչի աղբյուրը։ Կանչվում է `admin.server.ts` մուտքի միջոցով (ադմինի բոլոր էջերը)։
