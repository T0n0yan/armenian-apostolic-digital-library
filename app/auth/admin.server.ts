// Ադմինի մուտքի կետ. մասերը՝ app/auth/admin/ թղթապանակում (`require`, `owner`, `access`, `cookie`)։
export { ADMIN_PERMISSIONS, isAdminPermission, parsePermissions, type AdminPermission } from "../utils/admin-permissions";
export { type AdminIdentity, type AdminAccess, getOptionalTelegramAdmin, can, requireOwner, requirePermission, requireAdmin, requireSameOrigin } from "./admin/require.server";
export { accountList, isOwnerAccount, linkedAliases, isOwnerIdentity } from "./admin/owner.server";
export { createAdminNavigationCookie, clearAdminNavigationCookie, hasAdminNavigationCookie } from "./admin/cookie.server";

// Ինչ է անում այս ֆայլը. ադմինի ստուգումը՝ ով է ադմին (Cloudflare Access, OWNER_ACCOUNTS, admin_access աղյուսակ),
// ինչ իրավունքներ ունի, նույն կայքից է՞ կանչը, և ադմինի մենյուի cookie-ն։ Կանչում են ադմինի բոլոր էջերը։
