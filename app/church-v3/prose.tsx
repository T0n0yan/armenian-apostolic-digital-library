import { textParts } from "../utils/text-parts";
import { verseParts } from "./verses";

export const prose = "reading-body text-ink";

/** Մեկ տողը. «### …»՝ ենթավերնագիր մասի ներսում, «1. …»՝ ոսկե համարով, մնացածը՝ սովորական պարբերություն։ */
function Line({ value }: { value: string }) {
  if (value.startsWith("### ")) return <h3 className="v3-sub">{value.slice(4)}</h3>;
  const [, number, rest] = /^(\d{1,2})\.\s+(.+)$/su.exec(value) ?? [];
  if (number) return <p className={`${prose} v3-num`}><b>{number}.</b> <span>{rest}</span></p>;
  return <p className={prose}>{value}</p>;
}

/** Թեմայի տեքստը. ամեն տողը իր պարբերությունն է (առաջ իրար կպած էին), «- »-ով տողերը՝ ցուցակ։ */
export function Prose({ text }: { text: string }) {
  return <div className="v3-prose">{textParts(text).map((part, index) => part.kind === "list"
    ? <ul key={index} className={`${prose} v3-ol`}>{part.items.map((item, at) => <li key={at}>{item}</li>)}</ul>
    : part.text.split(/\n+/u).map((line) => line.trim()).filter(Boolean).map((line, at) => <Line key={`${index}-${at}`} value={line} />))}</div>;
}

/** Աստվածաշնչի խոսքերը՝ թռչնատառ սկզբնատառով, ինչպես ձեռագրերում (տիրոջ ընտրությունը, 2026-12-25)։ */
export function Verses({ text }: { text: string }) {
  return <div className="v3-verses">{verseParts(text).map((part, index) => "text" in part ? <Line key={index} value={part.text} /> : <figure key={index}>
    <blockquote><span className="ornate-initial">{part.word.charAt(0)}</span>{part.word.slice(1)}</blockquote>
    <figcaption>{part.place}</figcaption>
    {part.notes.map((line, at) => <p key={at}>{line}</p>)}
  </figure>)}</div>;
}

// Ինչ է անում այս ֆայլը. թեմայի երկար տեքստը բաժանում է պարբերությունների, համարակալված տողերի և ցուցակների, իսկ Աստվածաշնչի խոսքերը ձևավորում է թռչնատառով.
// կանչում են sections.tsx-ը և topics.tsx-ը։
