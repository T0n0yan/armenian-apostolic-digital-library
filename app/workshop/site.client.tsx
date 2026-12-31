// Արհեստանոցը կայքում՝ առանձին ծածկի մեջ (shadow DOM), որ կայքի տեսքը չփոխվի։
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { App } from "./app";
import { connectSite } from "./server";
import base from "./base.css?inline";
import editor from "./editor.css?inline";
import panels from "./panels.css?inline";

connectSite("/admin/workshop/api");

export default function SiteWorkshop() {
  const host = useRef<HTMLDivElement>(null), [root, setRoot] = useState<ShadowRoot | null>(null);
  useEffect(() => { setRoot(host.current!.shadowRoot ?? host.current!.attachShadow({ mode: "open" })); }, []);
  return <div ref={host}>{root && createPortal(<><style>{base + editor + panels}</style><App /></>, root)}</div>;
}

// Ինչ է անում այս ֆայլը. ցույց է տալիս արհեստանոցը կայքի էջում. կանչում է app/routes/admin-workshop.tsx-ը։
