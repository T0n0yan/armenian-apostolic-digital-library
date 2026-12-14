import { redirect } from "react-router";
import { newGuideBlockId } from "../utils/guide-old-ids";
import type { Route } from "./+types/church-hymns-redirect";

/** Հին հասցեն (/church/sharakanner) տանում է նորին (/church/hymnal)։ Ժամի հին id-ն (?hour=aravotyan) փոխվում է նորի։ */
export function loader({ params, request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const hour = url.searchParams.get("hour");
  const renamed = hour ? newGuideBlockId("hours", hour) : undefined;
  if (renamed) url.searchParams.set("hour", renamed);
  return redirect(`/church/hymnal${params.id ? `/${params.id}` : ""}${url.search}`, 301);
}
