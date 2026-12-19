// «Մագաղաթ՝ 3D» (միայն staging). մագաղաթի մոդելի ցուցադրություն։ Մոդելը ինքը՝ app/parchment3d/,
// այն կարելի է դնել ցանկացած էջում։ three.js-ը բեռնվում է միայն այստեղ (dynamic import)։
import { useEffect, useRef, useState } from "react";
import { BookOpen, Download, RotateCcw } from "lucide-react";
import type { Route } from "./+types/parchment";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { seoMeta } from "../utils/seo";
import type { ParchmentViewer } from "../parchment3d/viewer";

export function meta({}: Route.MetaArgs) {
  return seoMeta({ title: "Մագաղաթ՝ 3D — Apostolic.am", description: "Մագաղաթի եռաչափ մոդել՝ փայտե գլաններով և ոսկե գլխիկներով։", path: "/parchment", index: false });
}

const button = "flex min-h-10 cursor-pointer items-center gap-2 rounded-button border border-edge bg-[var(--sheet-bg)] px-3.5 text-[13.5px] font-semibold text-gold-bright shadow-[0_1px_4px_rgb(0_0_0/25%)] disabled:cursor-default disabled:opacity-40";

export default function Parchment() {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<ParchmentViewer | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [open, setOpen] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    import("../parchment3d/viewer").then(({ createParchmentViewer, webglAvailable }) => {
      if (cancelled || !hostRef.current) return;
      if (!webglAvailable()) { setState("failed"); return; }
      viewerRef.current = createParchmentViewer(hostRef.current, (ok) => { if (!cancelled) setState(ok ? "ready" : "failed"); });
    }).catch(() => { if (!cancelled) setState("failed"); });
    return () => { cancelled = true; viewerRef.current?.dispose(); viewerRef.current = null; };
  }, []);

  const download = async () => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    setSaving(true);
    try {
      const blob = await viewer.exportGLB();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob); link.download = "magaghat.glb"; link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 4000);
    } finally { setSaving(false); }
  };

  return (
    <PageShell>
      <SiteNav />
      <PageHeader showSearch={false} backTo="/" backLabel="Գրադարան" title="Մագաղաթ՝ 3D" />
      <section className="mt-4 grid gap-3">
        <div className="paper-card relative h-[min(62svh,560px,92vw)] min-h-[300px] overflow-hidden bg-[radial-gradient(ellipse_at_50%_35%,#3b2a1a_0%,#1d140c_70%)]">
          <div ref={hostRef} className="absolute inset-0" />
          {state === "loading" ? (
            <div className="absolute inset-0 grid place-content-center text-[14px] font-semibold text-[#f3e6cc]" role="status" aria-live="polite">Բեռնվում է…</div>
          ) : null}
          {state === "failed" ? (
            <div className="absolute inset-0 grid place-content-center px-6 text-center text-[14px] text-[#f3e6cc]" role="alert">Այս սարքը չի կարողանում ցույց տալ 3D մոդելը։</div>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={button} disabled={state !== "ready"} onClick={() => { const v = viewerRef.current; if (v) setOpen(v.toggle()); }}>
            <BookOpen aria-hidden="true" size={16} />{open ? "Փակել" : "Բացել"}
          </button>
          <button type="button" className={button} disabled={state !== "ready"} onClick={() => viewerRef.current?.resetView()}>
            <RotateCcw aria-hidden="true" size={16} />Սկզբնական տեսք
          </button>
          <button type="button" className={button} disabled={state !== "ready" || saving} onClick={() => void download()}>
            <Download aria-hidden="true" size={16} />{saving ? "Պատրաստվում է…" : "Ներբեռնել GLB"}
          </button>
        </div>
        <p className="m-0 text-[13px] leading-[1.6] text-muted">
          Մատով՝ պտտել, երկու մատով՝ մեծացնել։ Տեքստը՝ Հովհաննու Ավետարանի սկիզբը, գրաբար (⚑ Ճշտել)։
        </p>
      </section>
    </PageShell>
  );
}
