import { safeReturnPath } from "../utils/return-path";
import { env } from "cloudflare:workers";
import { useEffect, useState } from "react";
import { Link } from "react-router";

import type { Route } from "./+types/auth-telegram";
import { createTelegramLoginSession, getOptionalTelegramUser, requireSameOriginUserRequest } from "../auth/telegram-user.server";
import { joinAccounts } from "../data/account-links.server";
import { signInAppUser } from "../data/registered-notify.server";
import { CandleLoader } from "../components/candle-loader";
import { PageShell } from "../components/page-layout";
import { NOINDEX } from "../utils/seo";

export function meta() {
  return [{ title: "Մուտք Telegram-ով — Apostolic.am" }, ...NOINDEX];
}

/**
 * Telegram returns the reader here with the signed result after "#tgAuthResult=" (a part of the
 * address the server never sees), so the page posts it back to be checked.
 */
export async function action({ request }: Route.ActionArgs) {
  requireSameOriginUserRequest(request);
  const body = (await request.json().catch(() => null)) as { result?: unknown } | null;
  const result = body?.result && typeof body.result === "object" ? body.result as Record<string, unknown> : null;
  const session = result ? await createTelegramLoginSession(request, result) : null;
  if (!session) return Response.json({ ok: false }, { status: 400, headers: { "cache-control": "no-store" } });
  const current = await getOptionalTelegramUser(request);
  await signInAppUser(env.DB, session.user, "Telegram (կայք)");
  // A reader signed in with Google joins that account to their Telegram one.
  // Միացման ձախողումը (հազվադեպ) չպետք է կոտրի մուտքը. batch-ը ատոմային է, նորից փորձել կարելի է։
  if (current?.source === "google") await joinAccounts(env.DB, current.id, session.user).catch(() => undefined);
  return Response.json({ ok: true, joined: current?.source === "google" }, { headers: { "set-cookie": session.cookie, "cache-control": "no-store" } });
}

function decodeResult(hash: string) {
  const encoded = new URLSearchParams(hash.replace(/^#/u, "")).get("tgAuthResult");
  if (!encoded || encoded === "false") return null;
  try {
    const binary = atob(encoded.replace(/-/gu, "+").replace(/_/gu, "/").padEnd(Math.ceil(encoded.length / 4) * 4, "="));
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(binary, (character) => character.charCodeAt(0)))) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export default function TelegramSignIn() {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    // Only a path on this site (as google.server's safeReturnPath, which the page can't import).
    const requested = new URLSearchParams(window.location.search).get("return");
    const returnTo = safeReturnPath(requested);
    const result = decodeResult(window.location.hash);
    // The signed result should not stay in the address or the history.
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    if (!result) { window.location.replace(returnTo); return; }
    void fetch("/auth/telegram", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ result }) })
      .then((response) => { if (response.ok) window.location.replace(returnTo); else setFailed(true); })
      .catch(() => setFailed(true));
  }, []);
  return (
    <PageShell>
      <section className="paper-panel mt-16 grid justify-items-center gap-3 px-5 py-9 text-center">
        {failed ? (
          <>
            <h1 className="m-0 font-noto text-[1.0625rem] text-ink">Telegram-ով մուտքը չհաջողվեց</h1>
            <p className="m-0 text-[0.8125rem] text-muted">Փորձեք նորից կամ մտեք Google-ով։</p>
            <Link className="font-bold text-gold-bright" to="/saved">Վերադառնալ «Իմ անկյունը»</Link>
          </>
        ) : (
          <>
            <CandleLoader />
            <p className="m-0 text-[0.8125rem] text-muted">Մուտք ենք գործում…</p>
          </>
        )}
      </section>
    </PageShell>
  );
}

// Ինչ է անում այս ֆայլը. կայքի Telegram մուտքի էջը. ստուգում է Telegram-ի պատասխանը, ստեղծում մուտքը, գրանցում ընթերցողին և միացնում Google հաշվին։
