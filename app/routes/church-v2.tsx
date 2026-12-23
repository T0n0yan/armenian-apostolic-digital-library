// «Կարգեր և վարքեր»-ի փորձնական տարբերակ (v2). նույն էջը, բայց «Ի՞նչ անել, երբ…»-ը կենաց ծառի ճյուղերին է։
import type { Route } from "./+types/church-v2";
import { ChurchHome } from "../components/church/church-home";
import { CHURCH_TITLE } from "../data/church";

export { loader } from "./church-v1";

export function meta({}: Route.MetaArgs) {
  return [{ title: `${CHURCH_TITLE} (v2) — Apostolic.am` }, { name: "robots", content: "noindex" }];
}

export default function ChurchV2({ loaderData }: Route.ComponentProps) {
  return <ChurchHome data={loaderData} situations="tree" />;
}

// Ինչ է անում այս ֆայլը. /church/v2՝ «Կարգեր և վարքեր»-ը կենաց ծառով, որ տերը համեմատի /church-ի քարտերի հետ։
