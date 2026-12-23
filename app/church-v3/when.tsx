import { ArrowRight, ChevronDown, ChevronRight } from "lucide-react";
import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router";
import { EditTextLink } from "../components/edit-text-link";
import { hasFlags, SourceNote } from "../components/etiquette-ui";
import { TextWithLists } from "../components/text-with-lists";
import { useFindFlash } from "../utils/find-flash";
import { onSummaryClick } from "../utils/smooth-details";
import { GoLink, slideOf, type Go } from "./parts";
import type { Decks, Moment, View } from "./types";
import { hashId } from "../utils/hash-id";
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

/** Մեկ տող. բացվում և փակվում է նույն սահուն շարժումով, ինչ մյուս էջերի հարցերը։ `opened`՝ հասցեն հենց այս իրավիճակինն է։ */
function Row({ item, at, opened, decks, go }: { item: Moment; at: number; /** Ամեն այցի նոր բանալի, որ նույն հղումը երկրորդ անգամ էլ բացի։ */ opened: string | null; decks: Decks; go: Go }) {
  const fold = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (!opened || !fold.current) return;
    fold.current.open = true;
    const timer = window.setTimeout(() => fold.current?.scrollIntoView({ block: "start" }), 60);
    return () => window.clearTimeout(timer);
  }, [opened]);
  return <li style={{ "--at": at } as React.CSSProperties}><details ref={fold} data-when={item.id} open={opened !== null || undefined}>
    <summary onClick={onSummaryClick}><h2>{small(item.title)}</h2><ChevronDown className="disclosure-chevron" aria-hidden="true" /></summary>
    <Answer item={item} decks={decks} go={go} />
  </details></li>;
}

/**
 * «Ի՞նչ անել, երբ…». առանց նկարի և 3D-ի. վերնագիրը նախադասության սկիզբն է, տողերը՝ շարունակությունը։
 * Սեղմելիս պատասխանը բացվում է հենց տողի տակ։ /church/when/birth-ը գալիս է բացված տողով։
 */
export function WhenContent({ view, moments, decks, go }: { view: View; moments: Moment[]; decks: Decks; go: Go }) {
  const { hash, key, pathname } = useLocation();
  useFindFlash(pathname, ".v3-when-page");
  // Հասցեն (որոնումից) կամ հին #-ով հասցեն (/church/when#death)
  const wanted = view.item ?? hashId(hash).replace(/^when-/u, "");
  return <div className="v3-when-page">
    <h1>Ի՞նչ անել, երբ…</h1>
    <ul className="paper-card">
      {moments.map((item, index) => <Row key={item.id} item={item} at={index} opened={item.id === wanted ? key : null} decks={decks} go={go} />)}
      <li style={{ "--at": moments.length } as React.CSSProperties}><Link to="/church/fasting"><h2>ուզում եմ պահք պահել</h2><ChevronRight aria-hidden="true" /></Link></li>
    </ul>
    <GoLink className="v3-link-row v3-when-more" to={{ kind: "asks", deck: "", index: 0 }} decks={decks} go={go}>Հաճախ տրվող հարցեր →</GoLink>
    <SourceNote flagged={hasFlags(moments)} />
  </div>;
}

// Ինչ է անում այս ֆայլը. «Ի՞նչ անել, երբ…» էջը (տվյալները՝ app/data/situations.ts, decks.server.ts, buildMoments)։
