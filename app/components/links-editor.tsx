import { Plus, Trash2 } from "lucide-react";
import { fieldControl } from "./ui-styles";
import type { GuideLink } from "../utils/guides";

const small = "inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full border border-edge bg-subtle px-3 text-[0.7812rem] font-bold text-ink";

/** Հղումների խմբագիր (անուն + հասցե)։ Հասցեն՝ «/church/…» կամ «https://youtu.be/…?t=125»։ */
export function LinksEditor({ links, onChange }: { links: GuideLink[]; onChange: (links: GuideLink[]) => void }) {
  const set = (index: number, patch: Partial<GuideLink>) => onChange(links.map((link, i) => i === index ? { ...link, ...patch } : link));
  return (
    <div className="grid gap-2">
      <span className="text-[0.8125rem] font-[720]">Հղումներ</span>
      {links.map((link, index) => (
        <div key={index} className="grid gap-1.5 min-[560px]:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto]">
          <input className={fieldControl} value={link.title} placeholder="Անուն (օր.՝ Տեր Մաշալյանի բացատրությունը)" onChange={(event) => set(index, { title: event.target.value })} />
          <input className={fieldControl} value={link.url} placeholder="/church/fasting կամ https://youtu.be/…?t=125" onChange={(event) => set(index, { url: event.target.value.trim() })} />
          <button className={small} type="button" onClick={() => onChange(links.filter((_, i) => i !== index))} aria-label="Հանել հղումը"><Trash2 aria-hidden="true" size={14} /></button>
        </div>
      ))}
      <button className={`${small} w-fit`} type="button" onClick={() => onChange([...links, { title: "", url: "" }])}><Plus aria-hidden="true" size={14} />Ավելացնել հղում</button>
      <p className="m-0 text-[0.75rem] text-faint">YouTube-ում կոնկրետ րոպեից՝ «Կիսվել» → «Սկսել …-ից» նշել, հղումը պատճենել։</p>
    </div>
  );
}
