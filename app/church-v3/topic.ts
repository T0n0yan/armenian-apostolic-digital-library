import { useEffect, useState } from "react";
import type { Slide, Topic } from "./types";

const known = new Map<string, Promise<Topic | null>>();

/** Տեքստը բերել նախապես (մատը տողի վրա, անցման սկզբում). երկրորդ անգամ ցանցին չի դիմում։ */
export function fetchTopic(slide: Slide) {
  let asked = known.get(slide.to);
  if (!asked) {
    asked = fetch(`/api/church-v3-topic?path=${encodeURIComponent(slide.to)}`).then((reply) => {
      if (!reply.ok) throw new Error(String(reply.status));
      return reply.json() as Promise<Topic | null>;
    });
    known.set(slide.to, asked);
    asked.catch(() => known.delete(slide.to));
  }
  return asked;
}

/** undefined՝ դեռ գալիս է, null՝ այս թեման v3-ում տեքստ դեռ չունի, "error"՝ կապ չկա։ */
export function useTopic(slide: Slide, first: Topic | null | undefined): Topic | null | undefined | "error" {
  const [topic, setTopic] = useState<Topic | null | undefined | "error">(first);
  useEffect(() => {
    if (first !== undefined) return;
    let live = true;
    fetchTopic(slide).then((value) => { if (live) setTopic(value); }, () => { if (live) setTopic("error"); });
    return () => { live = false; };
  }, [slide, first]);
  return topic;
}

// Ինչ է անում այս ֆայլը. ընթերցման էջի տեքստը բրաուզերում՝ բերել, հիշել, ցույց տալ։
