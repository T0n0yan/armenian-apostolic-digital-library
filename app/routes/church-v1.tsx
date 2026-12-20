// «Կարգեր և վարքեր»-ի փորձնական տարբերակ (v1). նույն էջը, բայց «Ի՞նչ անել, երբ…»-ը մագաղաթի մեջ է։
import type { Route } from "./+types/church-v1";
import { ChurchHome } from "../components/church/church-home";
import { CHURCH_TITLE } from "../data/church";

export { loader } from "./church";

export function meta({}: Route.MetaArgs) {
  return [{ title: `${CHURCH_TITLE} (v1) — Apostolic.am` }, { name: "robots", content: "noindex" }];
}

export default function ChurchV1({ loaderData }: Route.ComponentProps) {
  return <ChurchHome data={loaderData} situations="parchment" />;
}

// Ինչ է անում այս ֆայլը. /church/v1՝ «Կարգեր և վարքեր»-ը մագաղաթով, որ տերը համեմատի /church-ի քարտերի հետ։
