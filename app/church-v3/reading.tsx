import { startTransition, useEffect, useState } from "react";
import { useLocation } from "react-router";
import { hasFlags } from "../components/etiquette-ui";
import { useFindFlash } from "../utils/find-flash";
import { useTitleFocus } from "./focus";
import { FloatingHead, Head } from "./head";
import { Ending } from "./ending";
import { ReadHead, slideOf, type Go } from "./parts";
import { useAnchor, useTopic } from "./topic";
import { hasGallery, TopicText } from "./topics";
import type { Decks, View } from "./types";
import "./read.css";

type Props = { view: View; decks: Decks; go: Go; search: () => void; /** Մարում է ոլորված տեղում (անցման պահին)։ */ leaving: number | null; /** Եկել ենք անցումով, ոչ թե ուղիղ հղումով։ */ late: boolean };

/** Որքան սպասել տեքստին, մինչև վերնագիրը երևա առանց դրա (մվրկ)։ */
const PATIENCE = 900;

/** Մեկ թեմայի էջը՝ սովորական HTML, առանց 3D-ի։ Անցումից հետո վերնագիրն ու տեքստը հայտնվում են միասին։ */
export function Reading({ view, decks, go, search, leaving, late }: Props) {
  const slide = slideOf(view, decks);
  // Տոնացույցի տարին հասցեի մեջ է (?year=)
  const { pathname, search: query } = useLocation();
  const year = new URLSearchParams(query).get("year");
  const topic = useTopic(slide.to === "/church/calendar" && pathname === slide.to && year ? `${slide.to}?year=${year}` : slide.to);
  const came = topic !== undefined;
  const ready = Boolean(topic && topic !== "error");
  const [shown, setShown] = useState(!late);
  useEffect(() => {
    if (shown) return;
    const timer = window.setTimeout(() => startTransition(() => setShown(true)), came ? 0 : PATIENCE);
    return () => window.clearTimeout(timer);
  }, [shown, came]);
  useAnchor(ready && shown);
  useFindFlash(ready && shown ? slide.to : "", "#v3-text");
  useTitleFocus(shown && leaving === null, late ? 1 : 0);
  const head = { view, decks, go, search };
  return <div className="v3-page" data-late={late || undefined} data-leaving={leaving === null ? undefined : true} style={leaving === null ? undefined : { top: -leaving }}>
    <Head {...head} />
    {leaving === null ? <FloatingHead {...head} title={slide.title} /> : null}
    {shown ? <>
      <ReadHead slide={slide} />
      <article className="v3-body" id="v3-text" data-section-name={slide.title}>
        {topic === "error" ? <p role="alert">Տեքստը չբացվեց։ Ստուգեք կապը և փորձեք նորից։</p>
          : topic === null ? <p>Այս էջի տեքստը դեռ պատրաստ չէ։</p>
            : topic ? <TopicText topic={topic} slide={slide} /> : <div aria-busy="true"><Lines rows={9} /></div>}
      </article>
      <Ending view={view} decks={decks} go={go} share={topic && topic !== "error" && hasGallery(topic) ? null : slide.to}
        sources={topic && topic !== "error" && topic.kind === "detail" ? topic.more.sources : []} flagged={topic && topic !== "error" ? ("draft" in topic && topic.draft) || hasFlags(topic) : false} />
    </> : <div className="v3-body" />}
  </div>;
}

const Lines = ({ rows }: { rows: number }) => <span className="v3-lines" aria-hidden="true">{Array.from({ length: rows }, (_, at) => <i key={at} style={{ width: `${at === rows - 1 ? 46 : 100 - ((at * 7) % 13)}%` }} />)}</span>;

// Ինչ է անում այս ֆայլը. ընթերցման էջի կմախքը (վերնագիր, տեքստ). մասերը՝ topics.tsx, երկու սյունակը՝ columns.tsx, վերջի քարտը՝ ending.tsx։
