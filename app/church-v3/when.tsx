import { ArrowRight, ChevronRight, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { EditTextLink } from "../components/edit-text-link";
import { hasFlags, SourceNote } from "../components/etiquette-ui";
import { TextWithLists } from "../components/text-with-lists";
import { useFindFlash } from "../utils/find-flash";
import { GoLink, slideOf, type Go } from "./parts";
import type { Decks, Moment, View } from "./types";
import "./when.css";

const small = (title: string) => `${title.charAt(0).toLocaleLowerCase("hy")}${title.slice(1)}`;

/** Մեկ իրավիճակի ամբողջ պատասխանը. կարճը, քայլերը, ինչ պատրաստել, ում դիմել, հարցերը, կապված էջերը։ */
function Answer({ item, decks, go }: { item: Moment; decks: Decks; go: Go }) {
  return <div className="v3-answer" id={`when-${item.id}`} data-find-group>
    <p>{item.short}</p>
    <ol>{item.steps.map((step) => <li key={step}>{step}</li>)}</ol>
    <h3>Ի՞նչ նախապատրաստել</h3>
    <ul>{item.prepare.map((thing) => <li key={thing}>{thing}</li>)}</ul>
    <h3>Ո՞ւմ դիմել</h3>
    <TextWithLists className="text-ink" text={item.whom} />
    {item.faq?.length ? <><h3>Հարցեր</h3>{item.faq.map((ask) => <div key={ask.q} className="v3-answer-ask"><strong>{ask.q}</strong><TextWithLists className="text-ink" text={ask.a} /></div>)}</> : null}
    {item.related?.length ? <p className="v3-answer-links">{item.related.map((link) => <Link key={link.url} to={link.url}>{link.title} →</Link>)}</p> : null}
    {item.inside ? <GoLink className="v3-go" to={item.inside} decks={decks} go={go}><span>{`Ավելին՝ ${slideOf(item.inside, decks).title}`}</span><ArrowRight aria-hidden="true" /></GoLink> : null}
    <EditTextLink editKey={`situation:${item.id}`} className="mt-3 flex!" />
  </div>;
}

/**
 * «Ի՞նչ անել, երբ…». առանց նկարի և 3D-ի. վերնագիրը նախադասության սկիզբն է, տողերը՝ շարունակությունը։
 * Սեղմելիս պատասխանը բացվում է հենց տողի տակ, մյուս տողերը խամրում են։ /church/when/birth-ը գալիս է բացված տողով։
 */
export function WhenContent({ view, moments, decks, go }: { view: View; moments: Moment[]; decks: Decks; go: Go }) {
  const [open, setOpen] = useState<string | null>(view.item ?? null);
  const { hash, key, pathname } = useLocation();
  useFindFlash(pathname, ".v3-when-page");
  // Նոր հասցե (որոնումից) կամ հին #-ով հասցե (/church/when#death)
  useEffect(() => {
    const id = view.item ?? decodeURIComponent(hash.slice(1)).replace(/^when-/u, "");
    if (!id || !moments.some((item) => item.id === id)) return;
    setOpen(id);
    const timer = window.setTimeout(() => document.querySelector(`[data-when="${id}"]`)?.scrollIntoView({ block: "start" }), 60);
    return () => window.clearTimeout(timer);
  }, [view.item, hash, key, moments]);
  return <div className="v3-when-page" data-open={open ? true : undefined}>
    <h1>Ի՞նչ անել, երբ…</h1>
    <ul className="paper-card">
      {moments.map((item, index) => {
        const on = item.id === open;
        return <li key={item.id} data-when={item.id} data-on={on || undefined} style={{ "--at": index } as React.CSSProperties}>
          <h2><button type="button" aria-expanded={on} aria-controls={`when-${item.id}`} onClick={() => setOpen(on ? null : item.id)}><span>{small(item.title)}</span><Plus aria-hidden="true" /></button></h2>
          {on ? <Answer item={item} decks={decks} go={go} /> : null}
        </li>;
      })}
      <li style={{ "--at": moments.length } as React.CSSProperties}><h2><Link to="/church/fasting"><span>ուզում եմ պահք պահել</span><ChevronRight aria-hidden="true" /></Link></h2></li>
    </ul>
    <GoLink className="v3-link-row v3-when-more" to={{ kind: "asks", deck: "", index: 0 }} decks={decks} go={go}>Հաճախ տրվող հարցեր →</GoLink>
    <SourceNote flagged={hasFlags(moments)} />
  </div>;
}

// Ինչ է անում այս ֆայլը. «Ի՞նչ անել, երբ…» էջը (տվյալները՝ app/data/situations.ts, decks.server.ts, buildMoments)։
