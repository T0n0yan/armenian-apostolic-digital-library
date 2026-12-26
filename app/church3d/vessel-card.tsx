// Սեղմած սպասքի փոքր պատուհանը եկեղեցու ներսում (նույն տեսքն է, ինչ բառարանի պատուհանինը)։
import { useEffect } from "react";
import { X } from "lucide-react";
import { Link } from "react-router";
import type { VesselInfo } from "./vessel-info";

export function VesselCard({ info, onClose }: { info: VesselInfo; onClose: () => void }) {
  useEffect(() => {
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);
  return <div className="guide-stage-vessel rounded-card border border-edge" role="dialog" aria-label={`${info.word}՝ բացատրությունը`}>
    <div className="flex items-start justify-between gap-2">
      <strong className="font-noto text-[1.25rem] leading-tight font-semibold text-gold-bright">{info.word}</strong>
      <button className="-mt-1.5 -mr-2 grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-faint hover:text-ink" type="button" onClick={onClose} aria-label="Փակել"><X aria-hidden="true" size={17} /></button>
    </div>
    <div className="grid grid-cols-[4.5rem_1fr] items-center gap-3">
      <img className="h-21 w-18 rounded-button bg-subtle object-contain p-1" src={info.picture.src} alt="" width={72} height={84} />
      <p className="m-0 text-[0.9375rem] leading-normal text-ink">{info.meaning}</p>
    </div>
    <Link className="w-fit py-1 text-sm font-semibold text-gold-bright" to={info.picture.to}>Դիտել 3D-ով և կարդալ ավելին →</Link>
  </div>;
}

// Ինչ է անում այս ֆայլը. ցույց է տալիս սեղմած առարկայի նկարը, բացատրությունը և հղումը. կանչում է inside-stage.tsx-ը։
