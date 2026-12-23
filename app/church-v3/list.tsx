import { ChevronDown, ChevronRight } from "lucide-react";
import { useContext, useState } from "react";
import { Link } from "react-router";
import { TodayCard } from "../components/church-hub";
import { EditTextLink } from "../components/edit-text-link";
import { SourceNote } from "../components/etiquette-ui";
import { TextWithLists } from "../components/text-with-lists";
import { onSummaryClick } from "../utils/smooth-details";
import { GoLink, Hero, Picture, type Go } from "./parts";
import { sectionIndex, viewPath } from "./path";
import { useFindFlash } from "../utils/find-flash";
import { Shared, useAnchor } from "./topic";
import { EditLink } from "./topics";
import type { Ask, Decks, Slide, View } from "./types";
import "./list.css";

const RowInner = ({ topic }: { topic: Slide }) => <>
  <b aria-hidden="true">{topic.letter}</b>
  <span><strong>{topic.title}</strong>{topic.text ? <small>{topic.text}</small> : null}</span>
  <ChevronRight aria-hidden="true" size={17} />
</>;

/** Բացվող հարցեր՝ բաժնի ցանկի տակ։ */
function AskRows({ items }: { items: Ask[] }) {
  return <ul className="v3-ask-rows paper-card">{items.map((item) => <li key={item.id}><details id={item.id} data-find-group>
    <summary onClick={onSummaryClick}><span>{item.q}</span><ChevronDown className="disclosure-chevron" aria-hidden="true" size={18} /></summary>
    <div>
      <TextWithLists className="reading-body text-ink" text={item.a} />
      {item.to ? <Link className="v3-link-row" to={item.to}>Ավելին →</Link> : null}
    </div>
  </details></li>)}</ul>;
}

/** Բաժնի ներսը՝ գրքի ցանկի պես. նկար, վերնագիր և բոլոր թեմաները։ `onShow`՝ որ թեմայի նկարն է երևում։ */
export function ListContent({ view, decks, go, live, onShow }: { view: View; decks: Decks; go: Go; /** Էջը տեղում է (ոչ անցման պահին)։ */ live: boolean; onShow?: (id: string | null) => void }) {
  const section = decks[""][sectionIndex(view, decks)];
  const topics = decks[view.deck];
  const shared = useContext(Shared);
  const asks = shared?.extras.asks[view.deck] ?? [];
  useAnchor(live);
  useFindFlash(live ? viewPath(view, decks) : "", ".v3-flat");
  // Մկնիկի տակի թեմաները, որոնց նկարն արդեն պետք եղել է. վերջինը վերևում է
  const [seen, setSeen] = useState<{ ids: number[]; now: number | null }>({ ids: [], now: null });
  const show = (index: number) => {
    if (!onShow || !matchMedia("(hover: hover) and (min-width: 768px)").matches) return;
    setSeen((old) => ({ ids: old.ids.includes(index) ? old.ids : [...old.ids, index], now: index }));
    onShow(topics[index].id);
  };
  return <div className="v3-list" data-pick={seen.now !== null || undefined}>
    <Hero slide={section} over={seen.ids.map((index) => <Picture key={index} slide={topics[index]} on={index === seen.now} />)} />
    <div className="v3-contents">
    {view.deck === "year" && shared ? <TodayCard today={shared.extras.today} /> : null}
    <ol className="v3-rows paper-card">
      {topics.map((topic, index) => <li key={topic.id} style={{ "--at": index } as React.CSSProperties} onPointerEnter={() => show(index)} onFocus={() => show(index)}>
        {topic.out ? <Link className="v3-row" to={topic.to}><RowInner topic={topic} /></Link>
          : <GoLink className="v3-row" to={{ kind: "read", deck: view.deck, index }} decks={decks} go={go}><RowInner topic={topic} /></GoLink>}
      </li>)}
    </ol>
    {asks.length ? <section className="v3-list-asks" aria-labelledby="v3-asks">
      <h2 id="v3-asks">Հաճախ տրվող հարցեր</h2>
      <AskRows items={asks} />
      <GoLink className="v3-link-row" to={{ kind: "asks", deck: "", index: 0 }} decks={decks} go={go}>Բոլոր հարցերը →</GoLink>
    </section> : null}
    <div className="v3-list-edit"><EditLink to="/admin/guides" label="Խմբագրել ուղեցույցները" /><EditTextLink editKey={`section:${view.deck}`} /></div>
    <SourceNote />
    </div>
  </div>;
}

// Ինչ է անում այս ֆայլը. v3-ի բաժնի ներսի էջը՝ ցանկը։ Սովորական HTML է, 3D-ն աշխատում է միայն մտնելու և դուրս գալու պահին։
