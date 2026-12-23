import { startTransition, useEffect, useState } from "react";
import { useLocation } from "react-router";
import { hasFlags } from "../components/etiquette-ui";
import { useFindFlash } from "../utils/find-flash";
import { FloatingHead, Head } from "./head";
import { Ending } from "./ending";
import { ReadHead, slideOf, type Go } from "./parts";
import { useAnchor, useTopic } from "./topic";
import { hasGallery, TopicText } from "./topics";
import type { Decks, View } from "./types";
import "./read.css";

type Props = { view: View; decks: Decks; go: Go; search: () => void; /** Մարում է ոլորված տեղում (անցման պահին)։ */ leaving: number | null; /** Եկել ենք անցումով, ոչ թե ուղիղ հղումով։ */ late: boolean };

/** Մեկ թեմայի էջը՝ սովորական HTML, առանց 3D-ի։ */
export function Reading({ view, decks, go, search, leaving, late }: Props) {
  const slide = slideOf(view, decks);
  // Անցումից հետո նախ միայն վերևի մասը, տեքստը՝ մի պահ անց, որ անցման վերջը չծանրանա
  const [full, setFull] = useState(!late);
  useEffect(() => {
    if (full) return;
    const timer = window.setTimeout(() => startTransition(() => setFull(true)), 60);
    return () => window.clearTimeout(timer);
  }, [full]);
  const head = { view, decks, go, search };
  return <div className="v3-page" data-leaving={leaving === null ? undefined : true} style={leaving === null ? undefined : { top: -leaving }}>
    <Head {...head} />
    {leaving === null ? <FloatingHead {...head} title={slide.title} /> : null}
    <ReadHead slide={slide} />
    {full ? <Body view={view} decks={decks} go={go} late={late} /> : <div className="v3-body" />}
  </div>;
}

function Body({ view, decks, go, late }: { view: View; decks: Decks; go: Go; late: boolean }) {
  const slide = slideOf(view, decks);
  // Տոնացույցի տարին հասցեի մեջ է (?year=)
  const { pathname, search } = useLocation();
  const year = new URLSearchParams(search).get("year");
  const topic = useTopic(slide.to === "/church/calendar" && pathname === slide.to && year ? `${slide.to}?year=${year}` : slide.to);
  const ready = Boolean(topic && topic !== "error");
  useAnchor(ready);
  useFindFlash(ready ? slide.to : "", "#v3-text");
  return <>
    <article className="v3-body" id="v3-text" data-section-name={slide.title} data-late={late || undefined}>
      {topic === "error" ? <p role="alert">Տեքստը չբացվեց։ Ստուգեք կապը և փորձեք նորից։</p>
        : topic === null ? <p>Այս էջի տեքստը դեռ պատրաստ չէ։</p>
          : topic ? <TopicText topic={topic} slide={slide} /> : <div aria-busy="true"><Lines rows={9} /></div>}
    </article>
    <Ending view={view} decks={decks} go={go} share={topic && topic !== "error" && hasGallery(topic) ? null : slide.to}
      sources={topic && topic !== "error" && topic.kind === "detail" ? topic.more.sources : []} flagged={topic && topic !== "error" ? ("draft" in topic && topic.draft) || hasFlags(topic) : false} />
  </>;
}

const Lines = ({ rows }: { rows: number }) => <span className="v3-lines" aria-hidden="true">{Array.from({ length: rows }, (_, at) => <i key={at} style={{ width: `${at === rows - 1 ? 46 : 100 - ((at * 7) % 13)}%` }} />)}</span>;

// Ինչ է անում այս ֆայլը. ընթերցման էջի կմախքը (վերնագիր, տեքստ). մասերը՝ topics.tsx, երկու սյունակը՝ columns.tsx, վերջի քարտը՝ ending.tsx։
