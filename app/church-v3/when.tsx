import { ArrowRight, Plus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { GoLink, slideOf, type Go } from "./parts";
import type { Decks, Moment } from "./types";

const small = (title: string) => `${title.charAt(0).toLocaleLowerCase("hy")}${title.slice(1)}`;

/**
 * «Ի՞նչ անել, երբ…». առանց նկարի և 3D-ի. վերնագիրը նախադասության սկիզբն է, տողերը՝ շարունակությունը։
 * Սեղմելիս պատասխանը բացվում է հենց տողի տակ, մյուս տողերը խամրում են։
 */
export function WhenContent({ moments, decks, go }: { moments: Moment[]; decks: Decks; go: Go }) {
  const [open, setOpen] = useState<string | null>(null);
  return <div className="v3-when-page" data-open={open ? true : undefined}>
    <h1>Ի՞նչ անել, երբ…</h1>
    <ul>
      {moments.map((item, index) => {
        const on = item.id === open;
        return <li key={item.id} data-on={on || undefined} style={{ "--at": index } as React.CSSProperties}>
          <h2><button type="button" aria-expanded={on} aria-controls={`v3-when-${item.id}`} onClick={() => setOpen(on ? null : item.id)}><span>{small(item.title)}</span><Plus aria-hidden="true" /></button></h2>
          {on ? <div className="v3-answer" id={`v3-when-${item.id}`}>
            <p>{item.short}</p>
            <ol>{item.steps.map((step) => <li key={step}>{step}</li>)}</ol>
            {item.inside
              ? <GoLink className="v3-go" to={item.inside} decks={decks} go={go}><span>{`Ավելին՝ ${slideOf(item.inside, decks).title}`}</span><ArrowRight aria-hidden="true" /></GoLink>
              : <Link className="v3-go" to={item.to}><span>Ավելին</span><ArrowRight aria-hidden="true" /></Link>}
          </div> : null}
        </li>;
      })}
    </ul>
  </div>;
}

// Ինչ է անում այս ֆայլը. v3-ի «Ի՞նչ անել, երբ…» էջը (տվյալները՝ app/data/situations.ts, decks.server.ts, buildMoments)։
