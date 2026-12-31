import { BookOpenText, Box, Church, CirclePlay, Gauge, MapPin } from "lucide-react";
import { Link } from "react-router";

import { panelSection } from "./ui-styles";

/** «Կառավարում» էջի բաժինների հղումները։ */
export function AdminLinks() {
  return (
    <>
      <Link className={`${panelSection} flex items-center justify-between gap-3 text-inherit no-underline`} to="/admin/places">
        <span className="flex items-center gap-2 text-[1.0625rem] font-bold"><MapPin aria-hidden="true" size={19} className="text-gold" /> Սրբավայրեր</span>
        <span className="text-[0.8125rem] text-gold-bright">Առաջարկներ և քարտեզ →</span>
      </Link>

      <Link className={`${panelSection} flex items-center justify-between gap-3 text-inherit no-underline`} to="/admin/usage">
        <span className="flex items-center gap-2 text-[1.0625rem] font-bold"><Gauge aria-hidden="true" size={19} className="text-gold" /> Կայքի վիճակը</span>
        <span className="text-[0.8125rem] text-gold-bright">Անվճար սահմանաչափեր →</span>
      </Link>

      {/* Ժամանակավոր. կիրակնօրյա պատուհանի նախադիտում (պատասխանը չի պահվում)։ */}
      <a className={`${panelSection} flex items-center justify-between gap-3 text-inherit no-underline`} href="/?sunday=preview">
        <span className="flex items-center gap-2 text-[1.0625rem] font-bold"><Church aria-hidden="true" size={19} className="text-gold" /> Կիրակնօրյա պատուհան</span>
        <span className="text-[0.8125rem] text-gold-bright">Նախադիտում →</span>
      </a>

      <Link className={`${panelSection} flex items-center justify-between gap-3 text-inherit no-underline`} to="/admin/glossary">
        <span className="flex items-center gap-2 text-[1.0625rem] font-bold"><BookOpenText aria-hidden="true" size={19} className="text-gold" /> Բառարան</span>
        <span className="text-[0.8125rem] text-gold-bright">Բառեր և բացատրություններ →</span>
      </Link>

      <Link className={`${panelSection} flex items-center justify-between gap-3 text-inherit no-underline`} to="/admin/guides">
        <span className="flex items-center gap-2 text-[1.0625rem] font-bold"><Church aria-hidden="true" size={19} className="text-gold" /> Կարգեր և վարքեր</span>
        <span className="text-[0.8125rem] text-gold-bright">Ուղեցույցներ, ՀՏՀ, տոնացույց →</span>
      </Link>

      <Link className={`${panelSection} flex items-center justify-between gap-3 text-inherit no-underline`} to="/admin/help">
        <span className="flex items-center gap-2 text-[1.0625rem] font-bold"><CirclePlay aria-hidden="true" size={19} className="text-gold" /> Օգնության տեսանյութեր</span>
        <span className="text-[0.8125rem] text-gold-bright">Վերբեռնել →</span>
      </Link>

      <Link className={`${panelSection} flex items-center justify-between gap-3 text-inherit no-underline`} to="/admin/workshop">
        <span className="flex items-center gap-2 text-[1.0625rem] font-bold"><Box aria-hidden="true" size={19} className="text-gold" /> Եկեղեցիների արհեստանոց</span>
        <span className="text-[0.8125rem] text-gold-bright">Հավաքել 3D մոդել →</span>
      </Link>
    </>
  );
}

// Ինչ է անում այս ֆայլը. ադմինի բաժինների հղումների ցանկը. կանչում է app/routes/admin.tsx-ը։
