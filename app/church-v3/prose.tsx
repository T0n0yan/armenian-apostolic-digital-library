import { textParts } from "../utils/text-parts";

export const prose = "reading-body text-ink";

/** Մեկ տողը. «1. …»՝ ոսկե համարով, մեջբերումը՝ գրքի տառով (`verse`), մնացածը՝ սովորական պարբերություն։ */
function Line({ value, verse }: { value: string; verse?: boolean }) {
  const [, number, rest] = /^(\d{1,2})\.\s+(.+)$/su.exec(value) ?? [];
  if (number) return <p className={`${prose} v3-num`}><b>{number}.</b> <span>{rest}</span></p>;
  return <p className={prose} data-word={(verse && value.startsWith("«")) || undefined}>{value}</p>;
}

/** Թեմայի տեքստը. ամեն տողը իր պարբերությունն է (առաջ իրար կպած էին), «- »-ով տողերը՝ ցուցակ։ */
export function Prose({ text, verse }: { text: string; verse?: boolean }) {
  return <div className={verse ? "v3-prose v3-verse" : "v3-prose"}>{textParts(text).map((part, index) => part.kind === "list"
    ? <ul key={index} className={`${prose} v3-ol`}>{part.items.map((item, at) => <li key={at}>{item}</li>)}</ul>
    : part.text.split(/\n+/u).map((line) => line.trim()).filter(Boolean).map((line, at) => <Line key={`${index}-${at}`} value={line} verse={verse} />))}</div>;
}

// Ինչ է անում այս ֆայլը. թեմայի երկար տեքստը բաժանում է պարբերությունների, համարակալված տողերի և ցուցակների. կանչում են sections.tsx-ը և topics.tsx-ը։
