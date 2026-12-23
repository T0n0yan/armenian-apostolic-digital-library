// «Եկեղեցու կառուցվածքը» էջը սպասքի էջի սկզբունքով. վերևում 3D-ն, տակը մասերը, հետո՝ միայն ընտրված մասի նկարագրությունը։
import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { useLocation } from "react-router";
import { hashId } from "../utils/hash-id";
import { textParts } from "../utils/text-parts";
import { SectionCard, type Section } from "./columns";
import "./structure.css";

type StageProps = { parts: { id: string; name: string }[]; part: string; closer: boolean; church?: string | null; onPick: (id: string) => void; onWhole: () => void };
type ChurchType = { id: string; name: string; word: string };

/** 3D-ն իր ճյուղում է (feat/church-3d). երբ այն չկա, էջը բացվում է սովորական քարտերով (topics.tsx)։ */
const openStage = Object.values(import.meta.glob<{ GuideStage: ComponentType<StageProps> }>("../church3d/guide-stage.tsx"))[0];
const Stage = openStage ? lazy(() => openStage().then((module) => ({ default: module.GuideStage }))) : null;
const TYPES = Object.values(import.meta.glob<readonly ChurchType[]>("../church3d/types.ts", { eager: true, import: "CHURCH_TYPES" }))[0] ?? [];
export const hasStructureStage = Boolean(Stage);

/** Թաքնված մասը մնում է էջում. գտնում են Google-ը և բրաուզերի որոնումը (`until-found`)։ */
const veil = (on: boolean) => (on ? { hidden: "until-found" as unknown as boolean } : {});

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** «Տեսակների» տեքստը. ընդհանուր մասը և ամեն տեսակի իր տողը՝ կապված իրական եկեղեցու հետ։ */
function typeLines(text: string) {
  const parts = textParts(text);
  const lines = parts.flatMap((part) => part.kind === "list" ? part.items : []);
  const types = TYPES.flatMap((church) => {
    const line = lines.find((item) => item.includes(church.word));
    if (!line) return [];
    const cut = line.indexOf("՝");
    return [{ ...church, type: cut > 0 ? line.slice(0, cut) : line, about: cut > 0 ? capital(line.slice(cut + 1).trim()) : "" }];
  });
  return { intro: parts.flatMap((part) => part.kind === "list" ? [] : [part.text]), types };
}

export function Structure({ sections, typesText, lead, after }: { sections: Section[]; typesText: string; lead?: ReactNode; after?: ReactNode }) {
  const [part, setPart] = useState(sections[0].id);
  const [closer, setCloser] = useState(false);
  const { intro, types } = typeLines(typesText);
  const [church, setChurch] = useState(types[0]?.id ?? null);
  const box = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLElement>(null);
  const ids = sections.map((section) => section.id).join();

  const pick = useCallback((id: string) => {
    setPart(id);
    setCloser(true);
    window.history.replaceState(window.history.state, "", `#${id}`);
  }, []);

  // Հղումից կամ որոնումից եկած մասը (#altar)
  const { hash, key } = useLocation();
  useEffect(() => {
    const id = hashId(hash);
    if (!id || !ids.split(",").includes(id)) return;
    setPart(id);
    setCloser(true);
  }, [hash, key, ids]);

  // Բրաուզերի կամ կայքի որոնումը բառը գտավ թաքնված մասում. բացում ենք այն
  useEffect(() => {
    const root = box.current;
    const onFound = (event: Event) => {
      const found = event.target as HTMLElement;
      flushSync(() => {
        if (found.dataset.church) { setChurch(found.dataset.church); setPart("types"); }
        else if (found.dataset.part) setPart(found.dataset.part);
      });
    };
    root?.addEventListener("beforematch", onFound);
    return () => root?.removeEventListener("beforematch", onFound);
  }, []);

  // Ընտրված կոճակը միշտ երևում է շարքում
  useEffect(() => {
    for (const item of strip.current?.parentElement?.querySelectorAll<HTMLElement>(".v3-pick [aria-pressed='true']") ?? []) {
      const row = item.parentElement!;
      row.scrollTo({ left: item.offsetLeft - (row.clientWidth - item.offsetWidth) / 2, behavior: "smooth" });
    }
  }, [part, church]);

  const inTypes = part === "types" && types.length > 0;
  return <div className="v3-structure" ref={box}>
    <div className="v3-show paper-card">{Stage ? <Suspense fallback={null}><Stage parts={sections} part={part} closer={closer} church={inTypes ? church : null} onPick={pick} onWhole={() => setCloser(false)} /></Suspense> : null}</div>
    <nav className="v3-pick" aria-label="Եկեղեցու մասերը" ref={strip}>
      {sections.map(({ id, name }) => <button key={id} type="button" className="pill-link" aria-pressed={id === part} onClick={() => pick(id)}>{name}</button>)}
    </nav>
    {inTypes ? <div className="v3-pick" data-small role="group" aria-label="Եկեղեցիներ">
      {types.map(({ id, name }) => <button key={id} type="button" aria-pressed={id === church} onClick={() => setChurch(id)}>{name}</button>)}
    </div> : null}
    {sections.map((section) => <div key={section.id} data-part={section.id} {...veil(section.id !== part)}>
      <SectionCard section={section.id !== "types" || !types.length ? section : { ...section, body: <>
        {types.map((item) => <div key={item.id} className="v3-type" data-church={item.id} {...veil(item.id !== church)}>
          <h3 className="v3-sub">{item.type}</h3>
          <p className="reading-body m-0 text-ink">{item.about}</p>
        </div>)}
        {intro.map((text) => <p key={text} className="reading-body m-0 whitespace-pre-line text-ink">{text}</p>)}
      </> }} />
    </div>)}
    {lead}
    {after}
  </div>;
}

// Ինչ է անում այս ֆայլը. «Եկեղեցու կառուցվածքը» էջը. ընտրում ես մասը կամ իրական եկեղեցին, 3D-ն և նկարագրությունը փոխվում են տեղում. կանչում է topics.tsx-ը։
