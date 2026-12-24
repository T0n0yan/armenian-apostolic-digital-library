import { useState, type CSSProperties } from "react";
import { focusOf } from "./layout";
import { sourcesOf } from "./pictures";
import "./veil.css";

const url = (source?: string) => (source ? `url(${source})` : "none");

/**
 * Բաժնի նկարի մշուշոտ պատկերը. երևում է էջի առաջին իսկ կադրից (գալիս է HTML-ի հետ) և մարում, երբ իսկական նկարը պատրաստ է։
 * Դրա տակ CSS-ով սկսում է բեռնվել նաև իսկական նկարը, JavaScript-ին չսպասելով։
 */
export function Veil({ slug, hero = false, gone = false }: { slug: string; hero?: boolean; gone?: boolean }) {
  const [done, setDone] = useState(false);
  if (done) return null;
  const { full, small } = sourcesOf(slug);
  const { card, page } = focusOf(slug);
  const look = { "--day": url(small?.[0]), "--night": url(small?.[1]), "--day-full": url(full[0]), "--night-full": url(full[1]), "--focus": hero ? `50% ${page * 100}%` : `${card * 100}% 50%` } as CSSProperties;
  return <div className="v3-veil" data-hero={hero || undefined} data-gone={gone || undefined} style={look} aria-hidden="true" onTransitionEnd={() => setDone(true)} />;
}

// Ինչ է անում այս ֆայլը. էջը բացելիս նկարի տեղում ցույց է տալիս դրա մշուշոտ պատկերը. կանչում են experience.tsx-ը (սլայդ) և parts.tsx-ը (բաժնի էջ)։
