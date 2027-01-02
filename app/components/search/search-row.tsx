import { CalendarDays, ChevronRight, MapPin, Pencil } from "lucide-react";
import { memo } from "react";
import { Link } from "react-router";
import { placeThumbUrl } from "../../utils/places";
import type { FindRow, RowIcon } from "../../utils/site-find";
import { CategoryIcon } from "../category-icon";
import { MarkedAll } from "../church/search-marks";
import { EtiquetteIcon } from "../topic-icons";

type Props = { row: FindRow; onOpen: (row: FindRow) => void };

function Icon({ icon, size }: { icon: RowIcon; size: number }) {
  switch (icon.type) {
    case "number": return <span className="text-[1.0625rem] font-bold tabular-nums">{icon.value}</span>;
    case "calendar": return <CalendarDays size={size} strokeWidth={1.7} />;
    case "note": return <Pencil size={size - 2} strokeWidth={1.7} />;
    case "church": return <EtiquetteIcon size={size} />;
    case "place": {
      const picture = icon.icon ?? icon.cover;
      return picture ? <img className={icon.icon ? "size-10 object-contain" : "size-full object-cover"} src={placeThumbUrl(picture)} alt="" loading="lazy" decoding="async" /> : <MapPin size={size} strokeWidth={1.7} />;
    }
    default: return <CategoryIcon categoryId={icon.id ?? ""} size={size} />;
  }
}

/** Ցուցակի մեկ տող՝ նույն տեսքով, ինչ բաժնից էլ լինի արդյունքը։ */
export const SearchRow = memo(function SearchRow({ row, onOpen }: Props) {
  return (
    <Link className="paper-row flex min-h-[68px] items-center gap-3 px-3.5 py-3 text-inherit no-underline" to={row.href} onClick={() => onOpen(row)} data-find-row data-material-id={row.id}>
      <span className="grid size-11 shrink-0 place-items-center self-start overflow-hidden rounded-control bg-[rgb(217_181_111/16%)] text-gold-bright" aria-hidden="true"><Icon icon={row.icon} size={22} /></span>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="truncate text-[0.75rem] font-semibold text-gold">{row.section}</span>
        <strong className="line-clamp-3 font-noto text-[0.9688rem] leading-snug font-semibold text-ink"><MarkedAll text={row.title} marks={row.titleMarks} /></strong>
        {row.text ? <span className="line-clamp-2 text-[0.8125rem] leading-snug text-muted"><MarkedAll text={row.text} marks={row.textMarks} /></span> : null}
      </span>
      <ChevronRight className="row-arrow shrink-0 text-faint" aria-hidden="true" size={17} />
    </Link>
  );
});

/** Լավագույն պատասխանը՝ մեծ քարտով, ցուցակից վերև։ */
export function BestCard({ row, onOpen }: Props) {
  return (
    <Link className="paper-card search-best mt-4 flex items-center gap-3.5 p-4 text-inherit no-underline" to={row.href} onClick={() => onOpen(row)} data-find-row data-material-id={row.id}>
      <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-button bg-[linear-gradient(135deg,#e2c27e,#b07d2e)] text-[#2a1708]" aria-hidden="true"><Icon icon={row.icon} size={26} /></span>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="truncate text-[0.7812rem] font-semibold text-gold">{row.section}</span>
        <strong className="line-clamp-3 font-noto text-[1.125rem] leading-snug font-semibold text-ink">{row.title}</strong>
        {row.text ? <span className="line-clamp-3 text-[0.875rem] leading-snug text-muted"><MarkedAll text={row.text} marks={row.textMarks} /></span> : null}
      </span>
      <ChevronRight className="row-arrow shrink-0 text-gold" aria-hidden="true" size={19} />
    </Link>
  );
}

// Ինչ է անում այս ֆայլը. ընդհանուր որոնման արդյունքի տողը և լավագույնի մեծ քարտը. կանչում է search-body.tsx-ը։
