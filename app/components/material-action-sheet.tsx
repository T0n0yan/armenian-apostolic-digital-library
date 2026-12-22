import { Bookmark, Pencil } from "lucide-react";

import { BottomSheet } from "./bottom-sheet";
import { ReminderButton } from "./reminder-button";
import { ShareButton } from "./share-button";

const tile = "action-tile flex min-h-[70px] w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-button px-1 text-[0.7188rem] font-bold no-underline active:scale-[.96] disabled:opacity-60";

/**
 * A material's actions, opened by holding its card: save, remind, open in Telegram, share, and
 * edit the personal note for saved materials.
 */
export function MaterialActionSheet({ open, onClose, material, canSave, isSaved, isSaving, allowNoteEditing, onBookmark, onEditNote, shareText, pageUrl }: {
  open: boolean;
  onClose: () => void;
  material: { id: string; title: string; telegramUrl: string };
  canSave: boolean;
  isSaved: boolean;
  isSaving: boolean;
  allowNoteEditing: boolean;
  onBookmark: () => void;
  onEditNote: () => void;
  shareText: string;
  pageUrl: string;
}) {
  return (
    <BottomSheet open={open} onClose={onClose} label="Գործողություններ" className="gap-3 p-4">
      <strong className="line-clamp-2 px-1 text-center font-noto text-[0.9375rem] leading-snug text-ink">{material.title}</strong>
      <div className="action-bar">
        {canSave ? (
          <button className={tile} type="button" disabled={isSaving} onClick={onBookmark}>
            <Bookmark aria-hidden="true" size={20} strokeWidth={1.9} fill={isSaved ? "currentColor" : "none"} />
            <span>{isSaved ? "Հանել" : "Պահել"}</span>
          </button>
        ) : null}
        {canSave ? <ReminderButton className={tile} materialId={material.id} title={material.title} label /> : null}
        <ShareButton className={tile} pageUrl={pageUrl} label />
      </div>
      {allowNoteEditing && isSaved ? (
        <button className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-button border border-edge bg-subtle text-[0.8125rem] font-semibold text-ink" type="button" onClick={onEditNote}>
          <Pencil aria-hidden="true" size={16} /> Խմբագրել նշումը
        </button>
      ) : null}
      {!canSave ? <p className="m-0 text-center text-[0.75rem] text-muted">Պահելու և հիշեցնելու համար մուտք գործեք «Իմ անկյունը» բաժնից։</p> : null}
    </BottomSheet>
  );
}
