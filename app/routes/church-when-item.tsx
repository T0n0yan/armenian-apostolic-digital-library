import { redirect } from "react-router";
import type { Route } from "./+types/church-when-item";
import { SITUATIONS } from "../data/situations";

/** Ամեն իրավիճակ ցույց է տրվում իր թեմայի էջում (`home`). այս հասցեն միայն տանում է այնտեղ։ */
export function loader({ params }: Route.LoaderArgs) {
  const home = SITUATIONS.find((item) => item.id === params.id)?.home;
  if (!home) throw new Response("Not Found", { status: 404 });
  throw redirect(home, 301);
}

// Ինչ է անում այս ֆայլը. /church/when/:id՝ հին և կարճ հասցեները տանում է իրավիճակի թեմայի էջին (Մկրտություն, Ծիսակարգեր, Վարք եկեղեցում…)։
