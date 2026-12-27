import { Check, Image as ImageIcon, ImageOff, RotateCw, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { newTiles, preparePhoto, sendPhoto, type UploadTile } from "../utils/photo-upload";

type Job = { id: string; file?: File; blob?: Blob };

/**
 * Նկարների հերթ. ընտրելուն պես ամեն նկարի համար սալիկ (skeleton), հետո մեկ առ մեկ՝ պատրաստում
 * (WebP) և վերբեռնում իր առաջընթացով։ Սխալը մնում է իր սալիկի տակ, ոչ թե լուռ անհետանում։
 * `onUploaded`-ը կանչվում է հերթի վերջում, եթե գոնե մեկը հաջողվել է։
 */
export function usePhotoUploads(url: string, maxBytes: number, onUploaded?: () => unknown) {
  const [tiles, setTiles] = useState<UploadTile[]>([]);
  const queue = useRef<Job[]>([]);
  const running = useRef(false);
  const previews = useRef(new Set<string>());
  useEffect(() => () => previews.current.forEach((preview) => URL.revokeObjectURL(preview)), []);

  const update = (id: string, patch: Partial<UploadTile>) => setTiles((list) => list.map((tile) => (tile.id === id ? { ...tile, ...patch } : tile)));

  const run = async () => {
    if (running.current) return;
    running.current = true;
    let uploaded = 0;
    while (queue.current.length) {
      const job = queue.current.shift()!;
      let blob = job.blob;
      if (!blob) {
        update(job.id, { status: "preparing" });
        const ready = await preparePhoto(job.file!, maxBytes);
        if ("error" in ready) { update(job.id, { status: "error", error: ready.error }); continue; }
        blob = ready.blob;
        if (ready.noPreview) update(job.id, { blob, noPreview: true });
        else {
          const preview = URL.createObjectURL(blob);
          previews.current.add(preview);
          update(job.id, { preview, blob });
        }
      }
      update(job.id, { status: "uploading", progress: 0, error: undefined });
      const sent = await sendPhoto(url, blob, (share) => update(job.id, { progress: share }));
      if ("error" in sent) update(job.id, { status: "error", error: sent.error });
      else { update(job.id, { status: "done", progress: 1, key: sent.key }); uploaded += 1; }
    }
    running.current = false;
    if (uploaded) await onUploaded?.();
  };

  const add = (files: File[]) => {
    if (!files.length) return;
    const fresh = newTiles(files);
    setTiles((list) => [...list, ...fresh]);
    queue.current.push(...fresh.map((tile, index) => ({ id: tile.id, file: files[index] })));
    void run();
  };
  const retry = (tile: UploadTile) => {
    if (!tile.blob) return;
    update(tile.id, { status: "waiting", error: undefined, progress: 0 });
    queue.current.push({ id: tile.id, blob: tile.blob });
    void run();
  };
  const remove = (id: string) => {
    queue.current = queue.current.filter((job) => job.id !== id);
    setTiles((list) => list.filter((tile) => tile.id !== id));
  };
  const clearDone = () => setTiles((list) => list.filter((tile) => tile.status !== "done"));
  const busy = tiles.some((tile) => tile.status === "waiting" || tile.status === "preparing" || tile.status === "uploading");
  return { tiles, add, retry, remove, clearDone, busy };
}

const STATUS_TEXT: Record<UploadTile["status"], string> = {
  waiting: "Սպասում է…",
  preparing: "Պատրաստվում է…",
  uploading: "",
  done: "Պատրաստ է",
  error: "",
};

/** Մեկ նկարի սալիկը վերբեռնման ժամանակ. skeleton → նկար + առաջընթաց → ✓ կամ սխալի տեքստ։ */
export function UploadTileView({ tile, aspect = "aspect-[4/3]", onRemove, onRetry }: { tile: UploadTile; aspect?: string; onRemove: () => void; onRetry: () => void }) {
  const percent = Math.round(tile.progress * 100);
  const moving = tile.status === "preparing" || tile.status === "uploading";
  return (
    <figure className="m-0 grid content-start gap-1.5">
      <div className={`relative overflow-hidden rounded-control ${aspect}`}>
        {tile.preview
          ? <img className={`size-full object-cover ${tile.status === "error" ? "opacity-40" : ""}`} src={tile.preview} alt="" />
          : tile.status === "error"
            ? <span className="grid size-full place-items-center bg-subtle text-faint"><ImageOff aria-hidden="true" size={26} /></span>
            : tile.noPreview
            ? <span className="grid size-full place-items-center gap-1 bg-subtle text-[0.6875rem] text-muted"><ImageIcon aria-hidden="true" size={26} className="text-gold" />HEIC</span>
            : <span className="page-bone block size-full" />}
        {!moving ? (
          <button type="button" aria-label="Հանել նկարը" onClick={onRemove}
            className="absolute top-1 right-1 grid size-7 cursor-pointer place-items-center rounded-full border-0 bg-[rgb(17_8_22/70%)] text-white"><X aria-hidden="true" size={15} /></button>
        ) : null}
      </div>
      {tile.status === "error" ? (
        <div className="grid gap-1">
          <p className="m-0 text-[0.75rem] leading-snug font-semibold text-danger" role="alert">{tile.error}</p>
          {tile.blob ? (
            <button type="button" onClick={onRetry} className="inline-flex min-h-8 w-fit cursor-pointer items-center gap-1 rounded-control border border-edge bg-subtle px-2 text-[0.75rem] font-semibold text-ink">
              <RotateCw aria-hidden="true" size={12} /> Կրկին փորձել
            </button>
          ) : null}
        </div>
      ) : (
        <div className="grid gap-1">
          <span className="h-1.5 overflow-hidden rounded-full bg-subtle" role="progressbar" aria-label="Վերբեռնում" aria-valuemin={0} aria-valuemax={100} aria-valuenow={tile.status === "done" ? 100 : percent}>
            <span className="block h-full bg-[linear-gradient(90deg,#b07d2e,#e2c27e)] transition-[width] duration-200" style={{ width: `${tile.status === "done" ? 100 : tile.status === "uploading" ? percent : 0}%` }} />
          </span>
          <span className={`flex items-center gap-1 text-[0.7188rem] ${tile.status === "done" ? "font-semibold text-[#3f8f5a]" : "text-muted"}`}>
            {tile.status === "done" ? <Check aria-hidden="true" size={12} strokeWidth={3} /> : null}
            {tile.status === "uploading" ? `${percent}%` : STATUS_TEXT[tile.status]}
          </span>
        </div>
      )}
    </figure>
  );
}
