import { createContext, useContext, useEffect, useState } from "react";
import { useLocation } from "react-router";
import { hashId } from "../utils/hash-id";
import { openAround } from "../utils/until-found";
import type { Extras, Topic } from "./types";

/** Այն էջի տեքստը, որը եկել է սերվերից հասցեի հետ միասին (ուղիղ հղումով բացելիս)։ */
export type First = { path: string; value: Topic | null } | null;
export const FirstTopic = createContext<First>(null);

/** Բոլոր էկրաններին պետք եղածը. այսօրը, բաժինների հարցերը, որոնումը բառով բացելը։ */
export const Shared = createContext<{ extras: Extras; openSearch: (query: string) => void } | null>(null);

const known = new Map<string, Promise<Topic | null>>();

/** Տեքստը բերել նախապես (մատը տողի վրա, անցման սկզբում). երկրորդ անգամ ցանցին չի դիմում։ */
export function fetchTopic(address: string) {
  let asked = known.get(address);
  if (!asked) {
    asked = fetch(`/api/church-v3-topic?path=${encodeURIComponent(address)}`).then((reply) => {
      if (!reply.ok) throw new Error(String(reply.status));
      return reply.json() as Promise<Topic | null>;
    });
    known.set(address, asked);
    asked.catch(() => known.delete(address));
  }
  return asked;
}

/** undefined՝ դեռ գալիս է, null՝ այդ էջը տեքստ չունի, "error"՝ կապ չկա։ */
export function useTopic(address: string): Topic | null | undefined | "error" {
  const first = useContext(FirstTopic);
  const ready = first?.path === address ? first.value : undefined;
  const [came, setCame] = useState<{ address: string; value: Topic | null | "error" } | null>(null);
  useEffect(() => {
    if (ready !== undefined) return;
    let live = true;
    fetchTopic(address).then((value) => { if (live) setCame({ address, value }); }, () => { if (live) setCame({ address, value: "error" }); });
    return () => { live = false; };
  }, [address, ready]);
  return ready !== undefined ? ready : came?.address === address ? came.value : undefined;
}

/** Հասցեի #մասը ցույց տալ, երբ էջի տեքստն արդեն տեղում է. բացվող տողը բացվում է։ */
export function useAnchor(ready: boolean) {
  const { hash, key } = useLocation();
  useEffect(() => {
    if (!ready || !hash) return;
    const timer = window.setTimeout(() => {
      const target = document.getElementById(hashId(hash));
      if (!target) return;
      openAround(target);
      const fold = target.closest("details");
      const show = target.closest(".v3-structure"); // կառուցվածքի էջում մասը բացվում է տեղում, 3D-ի տակ
      if (show) { show.scrollIntoView({ block: "start" }); return; }
      target.scrollIntoView({ block: fold && fold.offsetHeight < window.innerHeight * 0.7 ? "center" : "start" });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [ready, hash, key]);
}

// Ինչ է անում այս ֆայլը. էջի տեքստը բրաուզերում՝ բերել, հիշել, ցույց տալ, հասցեի #մասը գտնել։
