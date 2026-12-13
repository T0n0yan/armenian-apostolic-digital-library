import { X } from "lucide-react";

import { chatFileUrl } from "../../utils/private-chat";

/** Նկարը ամբողջ էկրանով. ցանկացած տեղ սեղմելիս փակվում է։ */
export function ImageViewer({ fileId, onClose }: { fileId: number; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/90 p-3" role="dialog" aria-label="Նկար" onClick={onClose}>
      <img className="max-h-full max-w-full object-contain" src={chatFileUrl(fileId)} alt="Նկար" />
      <button type="button" className="absolute right-3 top-[calc(var(--tg-inset-top,0px)+12px)] grid size-10 cursor-pointer place-items-center rounded-full border-0 bg-white/15 text-white" aria-label="Փակել"><X aria-hidden="true" size={20} /></button>
    </div>
  );
}

// Ինչ է անում այս ֆայլը. անձնական չատի նկարը ամբողջ էկրանով բացելը։ Ցույց է տալիս private-chat.tsx-ը։
