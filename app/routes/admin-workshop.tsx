import { env } from "cloudflare:workers";
import { lazy, Suspense, useEffect, useState } from "react";
import { redirect } from "react-router";

import type { Route } from "./+types/admin-workshop";
import { requirePermission } from "../auth/admin.server";
import { RouteErrorPage } from "../components/error-page";

const Workshop = lazy(() => import("../workshop/site.client"));

export function meta() {
  return [{ title: "Եկեղեցիների արհեստանոց — Կառավարում" }, { name: "robots", content: "noindex" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  await requirePermission(request, env.DB, "workshop").catch((error: unknown) => {
    if (error instanceof Response && (error.status === 401 || error.status === 403)) throw redirect("/");
    throw error;
  });
  return null;
}

export default function AdminWorkshop() {
  // 3D-ն միայն բրաուզերում է աշխատում
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const wait = <p className="m-0 grid min-h-dvh place-items-center text-muted" role="status">Բացում եմ արհեստանոցը…</p>;
  return ready ? <Suspense fallback={wait}><Workshop /></Suspense> : wait;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <RouteErrorPage error={error} />;
}

// Ինչ է անում այս ֆայլը. /admin/workshop. եկեղեցիների արհեստանոցը՝ միայն «workshop» իրավունքով ադմինին. բացվում է /admin-ից։
